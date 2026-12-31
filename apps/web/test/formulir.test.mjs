import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = fileURLToPath(new URL('../src/', import.meta.url))

/** Tanpa `raise`, formulir mengira perintah yang ditolak sudah tersimpan: drafnya hilang dan galatnya hanya lewat sekilas. */
test('D34 · setiap formulir menampilkan penolakan server dan menjaga isiannya', () => {
  const bad = []
  let forms = 0
  for (const file of globSync('**/*.tsx', { cwd: root })) {
    const code = ts.createSourceFile(file, readFileSync(root + file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
    const calls = (node) => {
      if (ts.isCallExpression(node) && node.expression.getText() === 'run') {
        forms++
        if (!/raise: true/.test(node.arguments[4]?.getText() ?? ''))
          bad.push(file + ':' + (code.getLineAndCharacterOfPosition(node.pos).line + 1))
      }
      // Tindakan pada lembar pratinjau punya tombolnya sendiri, bukan bagian dari simpan formulir ini.
      if (!ts.isFunctionDeclaration(node)) ts.forEachChild(node, calls)
    }
    const walk = (node) => {
      if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && node.tagName.getText() === 'Form')
        for (const x of node.attributes.properties) if (x.name?.getText() === 'on') calls(x)
      ts.forEachChild(node, walk)
    }
    walk(code)
  }
  assert.ok(forms > 40, 'Hanya ' + forms + ' formulir terbaca')
  assert.deepEqual(bad, [])
})
