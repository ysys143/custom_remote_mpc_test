"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TreeSitterService = exports.treeService = void 0;
/* eslint-disable @typescript-eslint/no-var-requires */
const Parser = require("tree-sitter");
const JavaScript = require("tree-sitter-javascript");
const TypeScriptLangs = require("tree-sitter-typescript");
const Python = require("tree-sitter-python");
const Go = require("tree-sitter-go");
const Rust = require("tree-sitter-rust");
const languageMap = {
    js: JavaScript,
    jsx: JavaScript,
    ts: TypeScriptLangs.typescript,
    tsx: TypeScriptLangs.tsx,
    py: Python,
    go: Go,
    rs: Rust,
    sh: null, // No tree-sitter-bash, use regex fallback
    bash: null,
};
/**
 * Manages tree-sitter parsers for multiple languages.
 * Parsers are created lazily and cached per language extension.
 */
class TreeSitterService {
    parsers = new Map();
    getParser(language) {
        const ext = language.toLowerCase();
        if (this.parsers.has(ext)) {
            return this.parsers.get(ext);
        }
        if (!(ext in languageMap)) {
            return null; // Unsupported language
        }
        const lang = languageMap[ext];
        if (lang === null) {
            return null; // Shell scripts use fallback
        }
        const parser = new Parser();
        parser.setLanguage(lang);
        this.parsers.set(ext, parser);
        return parser;
    }
    /**
     * Parse source code and extract symbols (functions, classes, imports).
     */
    parseFile(code, language) {
        const parser = this.getParser(language);
        if (!parser) {
            return []; // Return empty for unsupported languages
        }
        try {
            const tree = parser.parse(code);
            const symbols = [];
            const visit = (node) => {
                if (language === "ts" ||
                    language === "tsx" ||
                    language === "js" ||
                    language === "jsx") {
                    this.extractJsTsSymbols(node, symbols);
                }
                else if (language === "py") {
                    this.extractPythonSymbols(node, symbols);
                }
                else if (language === "go") {
                    this.extractGoSymbols(node, symbols);
                }
                else if (language === "rs") {
                    this.extractRustSymbols(node, symbols);
                }
                for (let i = 0; i < node.childCount; i++) {
                    visit(node.child(i));
                }
            };
            visit(tree.rootNode);
            return symbols;
        }
        catch {
            return []; // Parse error, return empty
        }
    }
    extractJsTsSymbols(node, symbols) {
        if (node.type === "function_declaration" ||
            node.type === "method_definition") {
            const nameNode = node.childForFieldName("name");
            if (nameNode) {
                symbols.push({
                    type: "function",
                    name: nameNode.text,
                    line: node.startPosition.row + 1,
                    column: node.startPosition.column,
                });
            }
        }
        else if (node.type === "class_declaration") {
            const nameNode = node.childForFieldName("name");
            if (nameNode) {
                symbols.push({
                    type: "class",
                    name: nameNode.text,
                    line: node.startPosition.row + 1,
                    column: node.startPosition.column,
                });
            }
        }
        else if (node.type === "import_statement") {
            symbols.push({
                type: "import",
                name: node.text,
                line: node.startPosition.row + 1,
                column: node.startPosition.column,
            });
        }
    }
    extractPythonSymbols(node, symbols) {
        if (node.type === "function_definition") {
            const nameNode = node.childForFieldName("name");
            if (nameNode) {
                symbols.push({
                    type: "function",
                    name: nameNode.text,
                    line: node.startPosition.row + 1,
                    column: node.startPosition.column,
                });
            }
        }
        else if (node.type === "class_definition") {
            const nameNode = node.childForFieldName("name");
            if (nameNode) {
                symbols.push({
                    type: "class",
                    name: nameNode.text,
                    line: node.startPosition.row + 1,
                    column: node.startPosition.column,
                });
            }
        }
        else if (node.type === "import_statement" ||
            node.type === "import_from_statement") {
            symbols.push({
                type: "import",
                name: node.text,
                line: node.startPosition.row + 1,
                column: node.startPosition.column,
            });
        }
    }
    extractGoSymbols(node, symbols) {
        if (node.type === "function_declaration") {
            const nameNode = node.childForFieldName("name");
            if (nameNode) {
                symbols.push({
                    type: "function",
                    name: nameNode.text,
                    line: node.startPosition.row + 1,
                    column: node.startPosition.column,
                });
            }
        }
        else if (node.type === "method_declaration") {
            const nameNode = node.childForFieldName("name");
            if (nameNode) {
                symbols.push({
                    type: "function",
                    name: nameNode.text,
                    line: node.startPosition.row + 1,
                    column: node.startPosition.column,
                });
            }
        }
        else if (node.type === "type_declaration") {
            // Go structs/interfaces are type declarations
            for (let i = 0; i < node.childCount; i++) {
                const spec = node.child(i);
                if (spec.type === "type_spec") {
                    const nameNode = spec.childForFieldName("name");
                    if (nameNode) {
                        symbols.push({
                            type: "class",
                            name: nameNode.text,
                            line: spec.startPosition.row + 1,
                            column: spec.startPosition.column,
                        });
                    }
                }
            }
        }
        else if (node.type === "import_declaration") {
            symbols.push({
                type: "import",
                name: node.text,
                line: node.startPosition.row + 1,
                column: node.startPosition.column,
            });
        }
    }
    extractRustSymbols(node, symbols) {
        if (node.type === "function_item") {
            const nameNode = node.childForFieldName("name");
            if (nameNode) {
                symbols.push({
                    type: "function",
                    name: nameNode.text,
                    line: node.startPosition.row + 1,
                    column: node.startPosition.column,
                });
            }
        }
        else if (node.type === "struct_item" ||
            node.type === "enum_item" ||
            node.type === "impl_item") {
            const nameNode = node.childForFieldName("name");
            if (nameNode) {
                symbols.push({
                    type: "class",
                    name: nameNode.text,
                    line: node.startPosition.row + 1,
                    column: node.startPosition.column,
                });
            }
        }
        else if (node.type === "use_declaration") {
            symbols.push({
                type: "import",
                name: node.text,
                line: node.startPosition.row + 1,
                column: node.startPosition.column,
            });
        }
    }
}
exports.TreeSitterService = TreeSitterService;
exports.treeService = new TreeSitterService();
//# sourceMappingURL=tree-sitter.service.js.map