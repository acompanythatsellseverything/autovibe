import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { importTexts, readTexts } from '@/scripts/texts.mjs';

const LANGUAGES = ['es', 'en', 'ru', 'uk'];
const FILES = ['1-requisitos', '2-suscripcion', '3-valencia', '4-home'];
let root: string;
let folder: string;

/** Smallest complete set of files. `rows` are added to one of them, before its links. */
function write(rows: Record<string, string[]> = {}, leaveOut = '') {
  for (const file of FILES) {
    const lines = LANGUAGES.flatMap((l) => {
      const row = (key: string, text: string) => `${key}\t${l}\t${text} ${l}\tPR01`;
      return [
        row('title', `Title ${file}`), row('description', 'About'),
        ...(file === '4-home' ? [] : [row('h1', 'Heading'), row('opening', 'One.'), row('opening', 'Two.')]),
        ...(/^[13]/.test(file) ? [row('crumb', 'Crumb')] : []),
        ...(file.startsWith('1') ? [row('button.whatsapp', 'Write')] : []),
        ...(file.startsWith('2') ? [row('jump', 'Jump')] : []),
        ...(file.startsWith('3') ? [row('list.note', 'Note'), row('list.empty', 'Empty')] : []),
        row('s1.h', 'What do I need?'), row('s1.answer', 'A photo.'),
        ...(file === '4-home' ? [] : [row('s1.rule', 'Be 25.')]),
        ...(rows[file] ?? []).filter((r) => r.split('\t')[1] === l),
        row('link:/suscripcion', 'Cars'),
      ];
    }).filter((line) => !leaveOut || !line.startsWith(leaveOut));
    fs.writeFileSync(path.join(folder, `${file}.tsv`), ['key\tlanguage\ttext\tpromise_ids', ...lines, ''].join('\n'));
  }
  fs.writeFileSync(path.join(folder, 'llms-addition.txt'), '## Car subscription: facts\n\n- New fact\n');
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'texts-'));
  folder = path.join(root, 'texts');
  for (const dir of ['texts', 'content', 'public']) fs.mkdirSync(path.join(root, dir));
  fs.writeFileSync(path.join(root, 'public/llms.txt'), '# AutoVibe\n\n## Services\n\n- One\n\n## Languages\n\nFour\n');
});
afterEach(() => fs.rmSync(root, { recursive: true }));

describe('reading the texts', () => {
  it('joins rows of one key, keeps the order and makes neighbouring list rows one list', () => {
    write({ '1-requisitos': ['s1.p1\tes\tFirst.\t-', 's1.p1\tes\tStill first.\t-', 's1.li1\tes\ta\t-', 's1.li2\tes\tb\t-', 's1.p2\tes\tLast.\t-'] });
    const { requisitos } = readTexts(folder);
    expect(requisitos.es.opening).toBe('One. es Two. es');
    expect(requisitos.es.sections[0].blocks).toEqual([{ text: 'First. Still first.' }, { list: ['a', 'b'] }, { text: 'Last.' }]);
    expect(requisitos.es.sections[0].rule).toBe('Be 25. es');
    expect(requisitos.es.links).toEqual([{ href: '/suscripcion', text: 'Cars es' }]);
  });
  it('leaves the promise numbers out', () => {
    write();
    expect(JSON.stringify(readTexts(folder))).not.toContain('PR01');
  });
  it.each(['title\tru', 's1.answer\ten', 'h1\tuk', 'jump\tes', 'list.empty\tru'])('stops when "%s" is missing', (key) => {
    write({}, key);
    expect(() => readTexts(folder)).toThrow(new RegExp(key.split('\t')[1]));
  });
  it('stops at a key it does not know and at a row without four columns', () => {
    write({ '3-valencia': ['s1.x\tes\tText\t-'] });
    expect(() => readTexts(folder)).toThrow(/s1\.x/);
    write({ '3-valencia': ['s1.p1\tes\tText'] });
    expect(() => readTexts(folder)).toThrow(/3-valencia\.tsv/);
  });
  it('stops when a link leads to a part of a page that is not there', () => {
    write({ '1-requisitos': ['link:/suscripcion#sin-fianza\tes\tNo deposit\t-'] });
    expect(() => readTexts(folder)).toThrow(/sin-fianza/);
  });

  describe('calls to action', () => {
    const inAll = (...rows: [key: string, text: string][]) => ({ '1-requisitos': LANGUAGES.flatMap((l) => rows.map(([key, text]) => `${key}\t${l}\t${text}\t-`)) });
    const cta = () => readTexts(folder).requisitos.es.sections[0].cta;

    it('reads a line with a button, to a page or to WhatsApp', () => {
      write(inAll(['s1.cta.line', 'Which car?'], ['s1.cta.button:/suscripcion', 'Choose']));
      expect(cta()).toEqual({ line: 'Which car?', button: { href: '/suscripcion', text: 'Choose' } });
      write(inAll(['s1.cta.line', 'A question?'], ['s1.cta.button:whatsapp', 'Ask']));
      expect(cta()).toEqual({ line: 'A question?', button: { href: 'whatsapp', text: 'Ask' } });
    });
    it('reads a sentence with a linked part and drops the brackets', () => {
      write(inAll(['s1.cta.inline:/suscripcion', 'First [see the cars], then write.']));
      expect(cta()).toEqual({ before: 'First ', link: { href: '/suscripcion', text: 'see the cars' }, after: ', then write.' });
    });
    it('reads a heading for the cars with a button', () => {
      write(inAll(['s1.cta.heading', 'Which one?'], ['s1.cta.button:/suscripcion', 'All cars']));
      expect(cta()).toEqual({ heading: 'Which one?', button: { href: '/suscripcion', text: 'All cars' } });
    });
    it('keeps them out of the paragraphs', () => {
      write(inAll(['s1.p1', 'Text.'], ['s1.cta.line', 'Which car?'], ['s1.cta.button:/suscripcion', 'Choose']));
      expect(readTexts(folder).requisitos.es.sections[0].blocks).toEqual([{ text: 'Text.' }]);
    });
    it.each<[string, [string, string][]]>([
      ['a line without a button', [['s1.cta.line', 'Which car?']]],
      ['a button without a line', [['s1.cta.button:/suscripcion', 'Choose']]],
      ['a line and a heading', [['s1.cta.line', 'a'], ['s1.cta.heading', 'b'], ['s1.cta.button:/suscripcion', 'c']]],
      ['a sentence without a linked part', [['s1.cta.inline:/suscripcion', 'See the cars.']]],
      ['a sentence with two linked parts', [['s1.cta.inline:/suscripcion', '[See] the [cars].']]],
      ['two buttons', [['s1.cta.line', 'a'], ['s1.cta.button:/suscripcion', 'b'], ['s1.cta.button:whatsapp', 'c']]],
      ['an unknown address', [['s1.cta.line', 'a'], ['s1.cta.button:/coches', 'b']]],
    ])('stops at %s', (_, rows) => {
      write(inAll(...rows));
      expect(() => readTexts(folder)).toThrow(/requisitos/);
    });
    it('stops when one language has another call to action than the others', () => {
      const rows = inAll(['s1.cta.line', 'Which car?'], ['s1.cta.button:/suscripcion', 'Choose']);
      write({ '1-requisitos': rows['1-requisitos'].filter((r) => r.split('\t')[1] !== 'uk') });
      expect(() => readTexts(folder)).toThrow(/uk/);
    });
  });
});

describe('importing the texts', () => {
  const read = () => JSON.parse(fs.readFileSync(path.join(root, 'content/pages.json'), 'utf8'));
  it('gives a new day only to the language that changed', () => {
    write();
    importTexts(folder, root, '2026-12-27');
    write({ '3-valencia': ['s1.p1\tru\tNew.\t-'] });
    importTexts(folder, root, '2027-01-05');
    expect(read().valencia.ru.updated).toBe('2027-01-05');
    expect(read().valencia.es.updated).toBe('2026-12-27');
    expect(read().requisitos.ru.updated).toBe('2026-12-27');
  });
  it('puts its part into llms.txt once and keeps the other lines', () => {
    write();
    importTexts(folder, root, '2026-12-27');
    importTexts(folder, root, '2026-12-28');
    expect(fs.readFileSync(path.join(root, 'public/llms.txt'), 'utf8')).toBe('# AutoVibe\n\n## Services\n\n- One\n\n## Car subscription: facts\n\n- New fact\n\n## Languages\n\nFour\n');
  });
});
