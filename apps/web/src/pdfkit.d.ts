declare module 'pdfkit/js/pdfkit.standalone.js' {
  class Document {
    constructor(options?: { margin: number; size: string })
    on(event: 'data', callback: (chunk: Uint8Array) => void): this
    on(event: 'end', callback: () => void): this
    on(event: 'error', callback: (err: Error) => void): this
    text(value: string): this
    fontSize(size: number): this
    moveDown(size?: number): this
    end(): void
  }
  export default Document
}
