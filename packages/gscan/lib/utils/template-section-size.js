// Statement types that Handlebars compiles into code: each becomes a call site
// in the function generated for the template body (Program) that contains it.
// ContentStatement (static HTML) and CommentStatement compile to almost nothing,
// so they are not counted.
const COMPILED_STATEMENT_TYPES = new Set([
    'MustacheStatement',
    'BlockStatement',
    'PartialStatement',
    'PartialBlockStatement',
    'DecoratorBlock',
    'Decorator'
]);

/**
 * Returns the Programs nested directly inside a statement: a block's main body
 * and its `{{else}}` body. Each one compiles to its own function.
 * @param {object} statement Handlebars AST statement
 * @returns {object[]} nested Program nodes
 */
function getChildPrograms(statement) {
    return [statement.program, statement.inverse].filter(Boolean);
}

/**
 * Finds the largest number of compiled statements (helpers, blocks and partials)
 * directly inside any single template body of a Handlebars AST.
 *
 * Handlebars compiles every Program node (the file's top level, plus each block's
 * `program` and `inverse`) into one JavaScript function, so this is the number of
 * call sites in the largest function the template produces. Statements inside a
 * nested block count towards that block's Program, not its parent's.
 *
 * @param {object} ast Handlebars AST, as returned by Handlebars.parse
 * @returns {number} the largest count of compiled statements in one Program
 */
function getLargestSectionSize(ast) {
    if (!ast) {
        return 0;
    }

    let largest = 0;
    // Iterative walk, so deeply nested templates can't overflow the call stack
    const programs = [ast];

    while (programs.length) {
        const program = programs.pop();
        let count = 0;

        for (const statement of program.body || []) {
            if (COMPILED_STATEMENT_TYPES.has(statement.type)) {
                count += 1;
            }

            programs.push(...getChildPrograms(statement));
        }

        largest = Math.max(largest, count);
    }

    return largest;
}

module.exports = {
    COMPILED_STATEMENT_TYPES,
    getLargestSectionSize
};
