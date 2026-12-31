declare module 'pdfkit/js/pdfkit.standalone.js' {
  class Document {
    constructor(options?: { margin: number; size: string | [number, number] })
    on(event: 'data', callback: (chunk: Uint8Array) => void): this
    on(event: 'end', callback: () => void): this
    on(event: 'error', callback: (err: Error) => void): this
    text(
      value: string,
      x?: number,
      y?: number,
      options?: { width: number; align?: 'right' | 'left' | 'center' },
    ): this
    heightOfString(value: string, options: { width: number }): number
    font(name: string): this
    fillColor(value: string): this
    rect(x: number, y: number, width: number, height: number): this
    fill(value: string): this
    addPage(): this
    fontSize(size: number): this
    moveDown(size?: number): this
    image(src:string,x:number,y:number,options:{width:number}):this
    end(): void
  }
  export default Document
}
