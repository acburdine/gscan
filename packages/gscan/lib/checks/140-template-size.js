const _ = require('lodash');
const spec = require('../specs');
const {versions} = require('../utils');
const {getLargestSectionSize} = require('../utils/template-section-size');

const ruleCode = 'GS140-NO-LARGE-TEMPLATE-SECTIONS';

// Most helpers, blocks and partials allowed directly in one template body
// (one compiled function) before warning. Hand-written templates stay far below this.
const MAX_STATEMENTS_PER_SECTION = 250;

const checkTemplateSize = function checkTemplateSize(theme, options) {
    const checkVersion = _.get(options, 'checkVersion', versions.default);
    const ruleSet = spec.get([checkVersion]);

    if (!ruleSet.rules[ruleCode]) {
        return theme;
    }

    const failures = [];

    theme.files.forEach((themeFile) => {
        // Files that fail to parse are reported by GS005
        if (themeFile.ext !== '.hbs' || !themeFile.parsed || !themeFile.parsed.ast) {
            return;
        }

        const size = getLargestSectionSize(themeFile.parsed.ast);

        if (size > MAX_STATEMENTS_PER_SECTION) {
            failures.push({
                ref: themeFile.file,
                message: `${themeFile.file} has ${size} helpers, blocks or partials in a single section. ` +
                    'Handlebars compiles each section into one function, and functions this large render slowly ' +
                    'and can use gigabytes of memory on newer Node.js versions. ' +
                    'Move large lookup tables into data, or split the template into partials.'
            });
        }
    });

    if (failures.length > 0) {
        theme.results.fail[ruleCode] = {failures};
    } else {
        theme.results.pass.push(ruleCode);
    }

    return theme;
};

module.exports = checkTemplateSize;
module.exports.MAX_STATEMENTS_PER_SECTION = MAX_STATEMENTS_PER_SECTION;
