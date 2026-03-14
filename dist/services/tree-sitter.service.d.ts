export interface TreeSitterSymbol {
    type: "function" | "class" | "import" | "variable";
    name: string;
    line: number;
    column: number;
}
/**
 * Manages tree-sitter parsers for multiple languages.
 * Parsers are created lazily and cached per language extension.
 */
declare class TreeSitterService {
    private parsers;
    getParser(language: string): any | null;
    /**
     * Parse source code and extract symbols (functions, classes, imports).
     */
    parseFile(code: string, language: string): TreeSitterSymbol[];
    private extractJsTsSymbols;
    private extractPythonSymbols;
    private extractGoSymbols;
    private extractRustSymbols;
}
export declare const treeService: TreeSitterService;
export { TreeSitterService };
//# sourceMappingURL=tree-sitter.service.d.ts.map