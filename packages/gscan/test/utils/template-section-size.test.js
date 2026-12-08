const parse = require('../../lib/ast-linter/parser');
const {getLargestSectionSize} = require('../../lib/utils/template-section-size');

function sizeOf(source) {
    const {ast, error} = parse(source, 'test.hbs');
    expect(error).toBeUndefined();
    return getLargestSectionSize(ast);
}

describe('getLargestSectionSize', function () {
    it('returns 0 for a missing AST or an empty template', function () {
        expect(getLargestSectionSize(undefined)).toEqual(0);
        expect(sizeOf('')).toEqual(0);
    });

    it('counts mustaches, blocks and partials at the top level', function () {
        expect(sizeOf('{{title}} {{{body}}} {{#if a}}x{{/if}} {{> card}} {{#> layout}}y{{/layout}}')).toEqual(5);
    });

    it('counts decorators and decorator blocks', function () {
        expect(sizeOf('{{* activate}}{{#* inline "card"}}x{{/inline}}')).toEqual(2);
    });

    it('does not count static HTML or comments', function () {
        const html = '<div class="a"><p>Static text</p></div>\n'.repeat(500);
        expect(sizeOf(`${html}{{!-- comment --}}{{! another }}{{title}}`)).toEqual(1);
    });

    it('counts each block body separately from its parent', function () {
        const inner = '{{a}}'.repeat(5);
        // Top level: 2 mustaches + 1 block = 3; inside the block: 5
        expect(sizeOf(`{{x}}{{#if c}}${inner}{{/if}}{{y}}`)).toEqual(5);
    });

    it('counts the else branch as its own section', function () {
        expect(sizeOf(`{{#if c}}{{a}}{{else}}${'{{b}}'.repeat(4)}{{/if}}`)).toEqual(4);
    });

    it('walks else-if chains and partial block bodies', function () {
        expect(sizeOf(`{{#if a}}x{{else if b}}${'{{c}}'.repeat(3)}{{/if}}`)).toEqual(3);
        expect(sizeOf(`{{#> layout}}${'{{c}}'.repeat(6)}{{/layout}}`)).toEqual(6);
    });

    it('finds the largest section in deeply nested templates', function () {
        const depth = 2000;
        const source = '{{#if a}}'.repeat(depth) + '{{b}}{{c}}' + '{{/if}}'.repeat(depth);
        expect(sizeOf(source)).toEqual(2);
    });
});
