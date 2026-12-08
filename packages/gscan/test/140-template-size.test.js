const utils = require('./utils');
const {check, format} = require('../lib');
const readTheme = require('../lib/read-theme');
const thisCheck = require('../lib/checks/140-template-size');
const {generateHasBlocks, writeTheme, removeTheme} = require('./utils/generate-theme');

const ruleCode = 'GS140-NO-LARGE-TEMPLATE-SECTIONS';
const {MAX_STATEMENTS_PER_SECTION} = thisCheck;

describe('140 Template size', function () {
    const themePaths = [];

    async function runCheck(files, options = {checkVersion: 'v6'}) {
        const themePath = await writeTheme(files);
        themePaths.push(themePath);

        const theme = await readTheme(themePath);
        return thisCheck(theme, options, themePath);
    }

    afterAll(async function () {
        await Promise.all(themePaths.map(removeTheme));
    });

    it('uses a threshold of 250 statements', function () {
        expect(MAX_STATEMENTS_PER_SECTION).toEqual(250);
    });

    it('warns about a generated partial over the threshold', async function () {
        const output = await runCheck({
            'index.hbs': '{{> quick-download}}',
            'partials/quick-download.hbs': generateHasBlocks(300)
        });

        utils.assertValidThemeObject(output);
        expect(Object.keys(output.results.fail)).toEqual([ruleCode]);
        expect(output.results.pass).not.toContain(ruleCode);

        const failures = output.results.fail[ruleCode].failures;
        expect(failures).toHaveLength(1);
        expect(failures[0].ref).toEqual('partials/quick-download.hbs');
        expect(failures[0].message).toContain('partials/quick-download.hbs has 300 helpers, blocks or partials in a single section');
    });

    it('warns about a partial that no template uses', async function () {
        const output = await runCheck({
            'index.hbs': '{{title}}',
            'partials/unused.hbs': generateHasBlocks(MAX_STATEMENTS_PER_SECTION + 1)
        });

        expect(output.results.fail[ruleCode].failures.map(f => f.ref)).toEqual(['partials/unused.hbs']);
    });

    it('does not warn at the threshold', async function () {
        const output = await runCheck({
            'index.hbs': '{{> quick-download}}',
            'partials/quick-download.hbs': generateHasBlocks(MAX_STATEMENTS_PER_SECTION)
        });

        expect(output.results.fail).toEqual({});
        expect(output.results.pass).toContain(ruleCode);
    });

    it('does not warn about a large file of plain HTML with a few mustaches', async function () {
        const html = '<section class="feature"><h2>Heading</h2><p>Some static copy for this section.</p></section>\n'.repeat(5000);
        const output = await runCheck({
            'index.hbs': `{{!< default}}\n<h1>{{title}}</h1>\n${html}{{content}}\n{{#if feature_image}}<img src="{{img_url feature_image}}">{{/if}}`
        });

        expect(output.results.fail).toEqual({});
        expect(output.results.pass).toContain(ruleCode);
    });

    it('does not warn when statements are spread across nested blocks', async function () {
        const twoHundred = '{{title}}\n'.repeat(200);
        const output = await runCheck({
            'index.hbs': `{{#if @member}}\n${twoHundred}{{/if}}\n${twoHundred}`
        });

        expect(output.results.fail).toEqual({});
        expect(output.results.pass).toContain(ruleCode);
    });

    it('ignores templates that fail to parse', async function () {
        const output = await runCheck({
            'index.hbs': '{{#if}}'
        });

        expect(output.results.fail).toEqual({});
        expect(output.results.pass).toContain(ruleCode);
    });

    it('does not run for v5', async function () {
        const output = await runCheck({
            'partials/quick-download.hbs': generateHasBlocks(300)
        }, {checkVersion: 'v5'});

        expect(output.results.fail).toEqual({});
        expect(output.results.pass).not.toContain(ruleCode);
    });

    it('gives exactly one warning naming a 3,000-block partial in a full check', async function () {
        const themePath = await writeTheme({
            'package.json': JSON.stringify({name: 'large-partial', version: '1.0.0'}),
            'index.hbs': '{{!< default}}{{#foreach posts}}{{title}}{{/foreach}}',
            'post.hbs': '{{!< default}}{{#post}}{{> quick-download}}{{/post}}',
            'default.hbs': '<html><head>{{ghost_head}}</head><body>{{{body}}}{{ghost_foot}}</body></html>',
            'partials/quick-download.hbs': generateHasBlocks(3000)
        });
        themePaths.push(themePath);

        for (const checkVersion of ['v6', 'canary']) {
            // check() resolves 'canary' to a concrete version in the options it's given
            const options = {checkVersion};
            const output = await check(themePath, options);
            const formatted = format(output, options);
            const warnings = formatted.results.warning.filter(w => w.code === ruleCode);

            expect(warnings).toHaveLength(1);
            expect(warnings[0].failures).toEqual([
                expect.objectContaining({ref: 'partials/quick-download.hbs'})
            ]);
            expect(warnings[0].failures[0].message).toContain('has 3000 helpers, blocks or partials');
        }
    });
});
