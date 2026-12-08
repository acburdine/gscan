const fs = require('fs/promises');
const os = require('os');
const path = require('path');

/**
 * Builds a machine-generated lookup partial like the ones this rule is meant to catch:
 * one `{{#has slug="..."}}` block per entry, all in the same template body.
 * @param {number} count number of blocks
 * @returns {string} template source
 */
function generateHasBlocks(count) {
    const lines = [];

    for (let i = 0; i < count; i++) {
        lines.push(`{{#has slug="slug-${i}"}}<div class="quick-download"><a class="button" href="https://example.com/file-${i}.zip">Download File ${i} (.zip)</a><span>file-${i}.zip · package</span></div>{{/has}}`);
    }

    return lines.join('\n');
}

/**
 * Writes a theme to a new temporary directory, so large generated templates
 * don't have to be committed as fixtures.
 * @param {Object<string, string>} files map of relative file path to content
 * @returns {Promise<string>} the theme's path
 */
async function writeTheme(files) {
    const themePath = await fs.mkdtemp(path.join(os.tmpdir(), 'gscan-test-theme-'));

    for (const [file, content] of Object.entries(files)) {
        const filePath = path.join(themePath, file);
        await fs.mkdir(path.dirname(filePath), {recursive: true});
        await fs.writeFile(filePath, content);
    }

    return themePath;
}

async function removeTheme(themePath) {
    await fs.rm(themePath, {recursive: true, force: true});
}

module.exports = {
    generateHasBlocks,
    writeTheme,
    removeTheme
};
