const MarkdownIt = require('markdown-it');
const sharp = require('sharp');
const yaml = require('js-yaml');
const { parse } = require('csv-parse/sync');
const { convert } = require('html-to-text');
const contentType = require('content-type');

const markdown = new MarkdownIt();

async function convertFragment(fragment, data, targetType) {
  const sourceType = fragment.mimeType;

  // Make sure the requested conversion is supported.
  if (!fragment.formats.includes(targetType)) {
    throw new Error('Unsupported conversion');
  }

  // Return original data without modifying it.
  if (sourceType === targetType) {
    return data;
  }

  // Image conversions.
  if (sourceType.startsWith('image/')) {
    const format = targetType.split('/')[1];

    return sharp(data).toFormat(format).toBuffer();
  }

  // Decode textual data using its declared charset.
  const { parameters } = contentType.parse(fragment.type);
  const charset = parameters.charset || 'utf-8';
  const text = new TextDecoder(charset).decode(data);

  // Markdown to HTML.
  if (sourceType === 'text/markdown' && targetType === 'text/html') {
    return Buffer.from(markdown.render(text));
  }

  // Convert supported textual formats to plain text.
  if (targetType === 'text/plain') {
    if (sourceType === 'text/markdown') {
      return Buffer.from(convert(markdown.render(text), { wordwrap: false }));
    }

    if (sourceType === 'text/html') {
      return Buffer.from(convert(text, { wordwrap: false }));
    }

    return Buffer.from(text);
  }

  // CSV to JSON.
  if (sourceType === 'text/csv' && targetType === 'application/json') {
    const records = parse(text, {
      columns: true,
      skip_empty_lines: true,
    });

    return Buffer.from(JSON.stringify(records));
  }

  // JSON to YAML.
  if (sourceType === 'application/json' && targetType === 'application/yaml') {
    const parsed = JSON.parse(text);

    return Buffer.from(yaml.dump(parsed));
  }

  throw new Error('Unsupported conversion');
}

module.exports = { convertFragment };
