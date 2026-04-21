import React, { useCallback, useState, useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import html2pdf from 'html2pdf.js';
import { Download, Save, Bold, Italic, Underline as UnderlineIcon, AlignLeft, AlignCenter, AlignJustify, List, ListOrdered, Link2, Image as ImageIcon } from 'lucide-react';
import { updateWorkspace } from '../api/workspace';

const TEMPLATES = {
  ieee: {
    label: 'IEEE',
    style: {
      fontFamily: '"Times New Roman", Times, serif',
      fontSize: '10pt',
      lineHeight: '1.15',
      textAlign: 'justify',
      columns: 2,
      columnGap: '0.25in',
    }
  },
  springer: {
    label: 'Springer',
    style: {
      fontFamily: '"Times New Roman", Times, serif',
      fontSize: '10pt',
      lineHeight: '1.4',
      textAlign: 'justify',
      columns: 1,
    }
  },
  apa: {
    label: 'APA',
    style: {
      fontFamily: '"Times New Roman", Times, serif',
      fontSize: '12pt',
      lineHeight: '2.0',
      textAlign: 'left',
      columns: 1,
    }
  },
  acm: {
    label: 'ACM',
    style: {
      fontFamily: 'Arial, Helvetica, sans-serif',
      fontSize: '9pt',
      lineHeight: '1.15',
      textAlign: 'justify',
      columns: 2,
      columnGap: '0.33in',
    }
  }
};

const ToolbarButton = ({ onClick, active, title, children }) => (
  <button
    onMouseDown={(e) => { e.preventDefault(); onClick(); }}
    title={title}
    style={{
      padding: '0.3rem 0.5rem',
      border: 'none',
      background: active ? '#E5E7EB' : 'transparent',
      borderRadius: '4px',
      cursor: 'pointer',
      color: active ? '#111827' : '#6B7280',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    {children}
  </button>
);

const WorkspaceEditor = ({ projectId, role, initialContent, initialTemplate, onTextSelect }) => {
  const [template, setTemplate] = useState(initialTemplate || 'ieee');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const isReadOnly = role === 'supervisor';

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Image.configure({ inline: false }),
      Link.configure({ openOnClick: false }),
    ],
    content: initialContent || '<p>Start writing your research paper here...</p>',
    editable: !isReadOnly,
    onSelectionUpdate: ({ editor }) => {
      if (isReadOnly && onTextSelect) {
        const { from, to } = editor.state.selection;
        if (from !== to) {
          const text = editor.state.doc.textBetween(from, to, ' ');
          onTextSelect(text);
        }
      }
    },
  });

  // Update content when initialContent changes (on first load)
  useEffect(() => {
    if (editor && initialContent && editor.getHTML() !== initialContent) {
      editor.commands.setContent(initialContent);
    }
  }, [initialContent]);

  const handleSave = async () => {
    if (isReadOnly || !editor) return;
    setSaving(true);
    try {
      await updateWorkspace(projectId, { content: editor.getHTML(), template_style: template });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPdf = () => {
    const el = document.getElementById('workspace-print-area');
    const opt = {
      margin: 1,
      filename: `paper_${template}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
    };
    html2pdf().set(opt).from(el).save();
  };

  const addImage = useCallback(() => {
    const url = window.prompt('Enter image URL:');
    if (url && editor) editor.chain().focus().setImage({ src: url }).run();
  }, [editor]);

  const setLink = useCallback(() => {
    const url = window.prompt('Enter URL:');
    if (url && editor) editor.chain().focus().setLink({ href: url }).run();
  }, [editor]);

  const tmpl = TEMPLATES[template];
  const editorStyle = {
    fontFamily: tmpl.style.fontFamily,
    fontSize: tmpl.style.fontSize,
    lineHeight: tmpl.style.lineHeight,
    textAlign: tmpl.style.textAlign,
    columnCount: tmpl.style.columns > 1 ? tmpl.style.columns : undefined,
    columnGap: tmpl.style.columnGap,
    padding: '1in',
    minHeight: '11in',
    background: 'white',
    boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
    border: '1px solid #E5E7EB',
    outline: 'none',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', height: '100%' }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <select
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
            style={{ padding: '0.4rem 0.75rem', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '0.875rem', cursor: 'pointer' }}
          >
            {Object.entries(TEMPLATES).map(([key, t]) => (
              <option key={key} value={key}>{t.label}</option>
            ))}
          </select>
          {isReadOnly && (
            <span style={{ fontSize: '0.8rem', color: '#92400E', background: '#FEF3C7', padding: '0.25rem 0.75rem', borderRadius: '99px', border: '1px solid #FDE68A' }}>
              👁 Read Only — Highlight text to comment
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {!isReadOnly && (
            <button className="btn-secondary" onClick={handleSave} disabled={saving} style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}>
              <Save size={14} /> {saved ? '✓ Saved!' : saving ? 'Saving...' : 'Save Draft'}
            </button>
          )}
          <button className="btn-primary" onClick={handleDownloadPdf} style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}>
            <Download size={14} /> Compile PDF
          </button>
        </div>
      </div>

      {/* Toolbar (hidden for supervisors) */}
      {!isReadOnly && editor && (
        <div style={{ display: 'flex', gap: '0.25rem', padding: '0.5rem', background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '8px', flexWrap: 'wrap', flexShrink: 0 }}>
          <ToolbarButton onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive('bold')} title="Bold">
            <Bold size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive('italic')} title="Italic">
            <Italic size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive('underline')} title="Underline">
            <UnderlineIcon size={15} />
          </ToolbarButton>

          <div style={{ width: '1px', background: '#D1D5DB', margin: '0 0.25rem' }} />

          {[1, 2, 3].map(n => (
            <ToolbarButton key={n} onClick={() => editor.chain().focus().toggleHeading({ level: n }).run()} active={editor.isActive('heading', { level: n })} title={`Heading ${n}`}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700 }}>H{n}</span>
            </ToolbarButton>
          ))}

          <div style={{ width: '1px', background: '#D1D5DB', margin: '0 0.25rem' }} />

          <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('left').run()} active={editor.isActive({ textAlign: 'left' })} title="Align Left">
            <AlignLeft size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('center').run()} active={editor.isActive({ textAlign: 'center' })} title="Center">
            <AlignCenter size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('justify').run()} active={editor.isActive({ textAlign: 'justify' })} title="Justify">
            <AlignJustify size={15} />
          </ToolbarButton>

          <div style={{ width: '1px', background: '#D1D5DB', margin: '0 0.25rem' }} />

          <ToolbarButton onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive('bulletList')} title="Bullet List">
            <List size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive('orderedList')} title="Numbered List">
            <ListOrdered size={15} />
          </ToolbarButton>

          <div style={{ width: '1px', background: '#D1D5DB', margin: '0 0.25rem' }} />

          <ToolbarButton onClick={setLink} active={editor.isActive('link')} title="Add Link">
            <Link2 size={15} />
          </ToolbarButton>
          <ToolbarButton onClick={addImage} active={false} title="Insert Image">
            <ImageIcon size={15} />
          </ToolbarButton>
        </div>
      )}

      {/* Editor Area */}
      <div style={{ flex: 1, overflowY: 'auto' }} className="no-scrollbar">
        <div id="workspace-print-area" style={editorStyle}>
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
};

export default WorkspaceEditor;
