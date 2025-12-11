import { 
  Document, 
  Packer, 
  Paragraph, 
  TextRun, 
  HeadingLevel, 
  Table, 
  TableRow, 
  TableCell, 
  BorderStyle,
  WidthType,
  AlignmentType,
  Indent
} from 'docx';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';

// Type definitions for AST nodes to avoid 'any'
interface ASTNode {
  type: string;
  children?: ASTNode[];
  value?: string;
  depth?: number; // for headings
  ordered?: boolean; // for lists
  url?: string; // for links
  title?: string; // for links
  lang?: string; // for code
}

/**
 * Traverses the Remark AST and converts nodes to docx elements.
 */
const transformNode = (node: ASTNode): any[] => {
  // Base case: Text node
  if (node.type === 'text') {
    return [new TextRun({ text: node.value || '' })];
  }

  // Formatting: Bold (strong)
  if (node.type === 'strong') {
    return (node.children || []).flatMap(child => {
      const runs = transformNode(child);
      return runs.map((run: TextRun) => new TextRun({ ...run.options, bold: true }));
    });
  }

  // Formatting: Italic (emphasis)
  if (node.type === 'emphasis') {
    return (node.children || []).flatMap(child => {
      const runs = transformNode(child);
      return runs.map((run: TextRun) => new TextRun({ ...run.options, italics: true }));
    });
  }

  // Formatting: Code (inline)
  if (node.type === 'inlineCode') {
    return [
      new TextRun({
        text: node.value || '',
        font: "Courier New",
        highlight: "yellow", // Simple highlight for code
      })
    ];
  }

  // Formatting: Link
  if (node.type === 'link') {
    // docx library handling of links within paragraphs is verbose; 
    // simplifying to blue underlined text for this demo implementation
    return (node.children || []).flatMap(child => {
      const runs = transformNode(child);
      return runs.map((run: TextRun) => new TextRun({ 
        ...run.options, 
        color: "0563C1", 
        underline: { type: "single" } 
      }));
    });
  }

  // Structural: Paragraph
  if (node.type === 'paragraph') {
    const childrenRuns = (node.children || []).flatMap(transformNode);
    return [
      new Paragraph({
        children: childrenRuns,
        spacing: { after: 200 },
      })
    ];
  }

  // Structural: Heading
  if (node.type === 'heading') {
    const childrenRuns = (node.children || []).flatMap(transformNode);
    let headingLevel = HeadingLevel.HEADING_1;
    
    switch (node.depth) {
      case 1: headingLevel = HeadingLevel.HEADING_1; break;
      case 2: headingLevel = HeadingLevel.HEADING_2; break;
      case 3: headingLevel = HeadingLevel.HEADING_3; break;
      case 4: headingLevel = HeadingLevel.HEADING_4; break;
      case 5: headingLevel = HeadingLevel.HEADING_5; break;
      case 6: headingLevel = HeadingLevel.HEADING_6; break;
    }

    return [
      new Paragraph({
        heading: headingLevel,
        children: childrenRuns,
        spacing: { before: 240, after: 120 },
      })
    ];
  }

  // Structural: List (Unordered/Ordered)
  // Note: Complex nested lists require context passing which is simplified here
  if (node.type === 'list') {
    return (node.children || []).flatMap((listItem: ASTNode) => {
        // List items usually contain a paragraph
        const itemChildren = listItem.children || [];
        return itemChildren.flatMap(p => {
            // Unwrap the paragraph to get runs, then wrap in a list paragraph
            const runs = (p.children || []).flatMap(transformNode);
            
            return new Paragraph({
                children: runs,
                bullet: {
                    level: 0
                }
            });
        });
    });
  }

  // Structural: Blockquote
  if (node.type === 'blockquote') {
    const children = (node.children || []).flatMap(transformNode);
    // Apply indentation/styling to paragraphs returned by children
    return children.map((para: Paragraph) => {
        if (para instanceof Paragraph) {
             // We can't easily modify an instantiated Paragraph in this lightweight mapper without reflection
             // In a robust app, we'd pass a context down. 
             // Re-creating for simplicity:
             return new Paragraph({
                 ...para.options,
                 indent: { left: 720 }, // ~0.5 inch
                 border: {
                     left: { color: "CCCCCC", space: 12, value: BorderStyle.SINGLE, size: 6 }
                 }
             })
        }
        return para;
    });
  }

  // Structural: Code Block
  if (node.type === 'code') {
    const lines = (node.value || '').split('\n');
    return lines.map(line => 
      new Paragraph({
        children: [new TextRun({ text: line, font: "Courier New", size: 20 })],
        shading: { fill: "F5F5F5" }, // Light gray background
      })
    );
  }

  // Structural: Table
  if (node.type === 'table') {
    const rows = (node.children || []).map((row: ASTNode) => {
      const cells = (row.children || []).map((cell: ASTNode) => {
        const cellContent = (cell.children || []).flatMap(transformNode);
        // cellContent is usually an array of Paragraphs or TextRuns. 
        // TableCell needs Paragraphs.
        const paragraphs = cellContent.map(c => c instanceof Paragraph ? c : new Paragraph({ children: [c] }));
        
        return new TableCell({
          children: paragraphs,
          width: { size: 100, type: WidthType.AUTO },
          borders: {
             top: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
             bottom: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
             left: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
             right: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
          },
          margins: { top: 100, bottom: 100, left: 100, right: 100 }
        });
      });
      return new TableRow({ children: cells });
    });

    return [
      new Table({
        rows: rows,
        width: { size: 100, type: WidthType.PERCENTAGE }
      })
    ];
  }

  // Fallback for unknown nodes: try to process children
  if (node.children) {
    return node.children.flatMap(transformNode);
  }

  return [];
};

export const generateDocxBlob = async (markdown: string): Promise<Blob> => {
  // 1. Parse Markdown to AST
  const processor = unified().use(remarkParse).use(remarkGfm);
  const ast = processor.parse(markdown) as ASTNode;

  // 2. Transform AST to DOCX nodes
  const docChildren = (ast.children || []).flatMap(transformNode);

  // 3. Create Document
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: docChildren,
      },
    ],
  });

  // 4. Pack to Blob
  return await Packer.toBlob(doc);
};
