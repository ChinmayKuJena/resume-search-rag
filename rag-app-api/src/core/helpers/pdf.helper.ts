import { PDFParse } from "pdf-parse";

export async function extractTextFromPDF(pdfBuffer: Buffer): Promise<string> {

    const data = new PDFParse({ data: pdfBuffer });
    const result = await data.getText();

    return result.text
        .replace(/\n{3,}/g, "\n\n")
        .replace(/\s+/g, " ")
        .trim();
}