declare module "pdf-parse" {
  interface PDFParseData {
    text: string;
    numpages: number;
    numrender: number;
    info: unknown;
    metadata: unknown;
    version: string;
  }
  function pdf(dataBuffer: Buffer, options?: unknown): Promise<PDFParseData>;
  export default pdf;
}
