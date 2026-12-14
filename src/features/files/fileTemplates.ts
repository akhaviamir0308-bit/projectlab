/**
 * Simple new-file templates for the file tree.
 */
export type FileTemplateId = 'blank' | 'html' | 'css' | 'js' | 'tsx'

export interface FileTemplate {
  id: FileTemplateId
  defaultName: string
  content: string
}

export const FILE_TEMPLATES: FileTemplate[] = [
  { id: 'blank', defaultName: 'untitled.txt', content: '' },
  {
    id: 'html',
    defaultName: 'page.html',
    content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Page</title>
</head>
<body>
  <h1>Hello</h1>
</body>
</html>
`,
  },
  {
    id: 'css',
    defaultName: 'styles.css',
    content: `body {
  margin: 0;
  font-family: system-ui, sans-serif;
}
`,
  },
  {
    id: 'js',
    defaultName: 'main.js',
    content: `console.log('ready');
`,
  },
  {
    id: 'tsx',
    defaultName: 'App.tsx',
    content: `export default function App() {
  return <div>Hello</div>
}
`,
  },
]

export function templateById(id: FileTemplateId): FileTemplate {
  return FILE_TEMPLATES.find(t => t.id === id) || FILE_TEMPLATES[0]
}
