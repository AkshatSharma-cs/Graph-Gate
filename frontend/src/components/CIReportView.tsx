import React, { useMemo, useState } from 'react';
import { AnalysisResult } from '../types';
import { fetchScanSarif } from '../api/client';
import { Download, Copy, Check, FileText, Code2 } from 'lucide-react';

interface CIReportViewProps {
  analysis: AnalysisResult;
}

/**
 * Renders inline markdown tokens (`code`, **bold**, *italic*, [links](url))
 * safely as React elements without dangerouslySetInnerHTML.
 */
function renderInlineMarkdown(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key++}
          className="font-mono text-[12px] bg-[#F3F4F6] text-[#111827] px-1.5 py-0.5 rounded-[4px] border border-[#E5E7EB]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key++} className="font-semibold text-[#111827]">
          {renderInlineMarkdown(token.slice(2, -2))}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key++} className="italic text-[#4B5563]">
          {renderInlineMarkdown(token.slice(1, -1))}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch && /^https?:\/\//i.test(linkMatch[2])) {
        nodes.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#111827] underline decoration-[#D1D5DB] hover:decoration-[#111827]"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function parseTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = parseTableRow(trimmed);
  return cells.length > 0 && cells.every((cell) => /^:?-{2,}:?$/.test(cell));
}

function getColumnAlignments(separatorLine: string): Array<'left' | 'center' | 'right'> {
  return parseTableRow(separatorLine).map((cell) => {
    const startsColon = cell.startsWith(':');
    const endsColon = cell.endsWith(':');
    if (startsColon && endsColon) return 'center';
    if (endsColon) return 'right';
    return 'left';
  });
}

const MarkdownHtmlRenderer: React.FC<{ markdown: string }> = ({ markdown }) => {
  const elements = useMemo(() => {
    const lines = markdown.replace(/\r\n/g, '\n').split('\n');
    const blocks: React.ReactNode[] = [];
    let i = 0;
    let key = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      // Horizontal rule
      if (/^(---|\*\*\*|___)$/.test(trimmed)) {
        blocks.push(<hr key={key++} className="border-t border-[#E5E7EB] my-5" />);
        i++;
        continue;
      }

      // Headings
      const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const content = renderInlineMarkdown(headingMatch[2]);
        if (level === 1) {
          blocks.push(
            <h1 key={key++} className="text-lg font-semibold text-[#111827] pb-2 border-b border-[#E5E7EB] mt-1 mb-3">
              {content}
            </h1>
          );
        } else if (level === 2) {
          blocks.push(
            <h2 key={key++} className="text-base font-semibold text-[#111827] pb-1.5 border-b border-[#E5E7EB] mt-6 mb-3">
              {content}
            </h2>
          );
        } else if (level === 3) {
          blocks.push(
            <h3 key={key++} className="text-sm font-semibold text-[#111827] mt-5 mb-2">
              {content}
            </h3>
          );
        } else {
          blocks.push(
            <h4 key={key++} className="text-xs font-semibold text-[#111827] mt-4 mb-2">
              {content}
            </h4>
          );
        }
        i++;
        continue;
      }

      // Blockquote
      if (trimmed.startsWith('>')) {
        const quoteLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
          i++;
        }
        blocks.push(
          <blockquote
            key={key++}
            className="border-l-2 border-[#D1D5DB] pl-3.5 py-1 my-3 text-xs text-[#4B5563] space-y-1 bg-[#FAFAFA]"
          >
            {quoteLines.map((qLine, idx) => (
              <p key={idx} className="leading-relaxed">
                {renderInlineMarkdown(qLine)}
              </p>
            ))}
          </blockquote>
        );
        continue;
      }

      // Markdown table
      if (trimmed.startsWith('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        const headers = parseTableRow(trimmed);
        const alignments = getColumnAlignments(lines[i + 1]);
        i += 2;
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          rows.push(parseTableRow(lines[i]));
          i++;
        }

        const alignClass = (idx: number) => {
          const align = alignments[idx] || 'left';
          if (align === 'center') return 'text-center';
          if (align === 'right') return 'text-right';
          return 'text-left';
        };

        blocks.push(
          <div key={key++} className="my-3 border border-[#E5E7EB] rounded-[4px] overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead className="bg-[#FAFAFA] border-b border-[#E5E7EB]">
                <tr>
                  {headers.map((header, idx) => (
                    <th
                      key={idx}
                      className={`px-3.5 py-2 font-semibold text-[#111827] ${alignClass(idx)}`}
                    >
                      {renderInlineMarkdown(header)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] bg-white">
                {rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-3.5 py-2 text-[#4B5563] ${alignClass(cIdx)}`}
                      >
                        {renderInlineMarkdown(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      // Unordered list
      if (/^[-*]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
          i++;
        }
        blocks.push(
          <ul key={key++} className="list-disc pl-5 my-2 space-y-1 text-xs text-[#374151]">
            {items.map((item, idx) => (
              <li key={idx} className="leading-relaxed">
                {renderInlineMarkdown(item)}
              </li>
            ))}
          </ul>
        );
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i++;
        }
        blocks.push(
          <ol key={key++} className="list-decimal pl-5 my-2 space-y-1 text-xs text-[#374151]">
            {items.map((item, idx) => (
              <li key={idx} className="leading-relaxed">
                {renderInlineMarkdown(item)}
              </li>
            ))}
          </ol>
        );
        continue;
      }

      // Paragraph (accumulate consecutive plain lines)
      const paraLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        !/^(#{1,4}\s+|>\s?|[-*]\s+|\d+\.\s+|---|\*\*\*|___|\|)/.test(lines[i].trim())
      ) {
        paraLines.push(lines[i]);
        i++;
      }

      blocks.push(
        <p key={key++} className="text-xs text-[#374151] leading-relaxed my-2">
          {paraLines.map((pLine, idx) => {
            const hasHardBreak = /\s{2}$/.test(pLine);
            const cleanLine = pLine.trimEnd();
            return (
              <React.Fragment key={idx}>
                {renderInlineMarkdown(cleanLine)}
                {idx < paraLines.length - 1 && (hasHardBreak ? <br /> : ' ')}
              </React.Fragment>
            );
          })}
        </p>
      );
    }

    return blocks;
  }, [markdown]);

  return <div className="font-sans text-[#111827]">{elements}</div>;
};

export const CIReportView: React.FC<CIReportViewProps> = ({ analysis }) => {
  const [activeTab, setActiveTab] = useState<'markdown' | 'sarif'>('markdown');
  const [copied, setCopied] = useState(false);
  const [sarifData, setSarifData] = useState<string | null>(null);
  const [loadingSarif, setLoadingSarif] = useState(false);

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(analysis.markdown_report);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLoadSarif = async () => {
    if (sarifData) return;
    setLoadingSarif(true);
    try {
      const data = await fetchScanSarif(analysis.scan_id);
      setSarifData(JSON.stringify(data, null, 2));
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingSarif(false);
    }
  };

  const handleDownloadSarif = () => {
    const blob = new Blob([sarifData || ''], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `graphgate-scan-${analysis.scan_id}.sarif`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Tab Switcher & Actions */}
      <div className="flex items-center justify-between bg-white p-2.5 rounded-[4px] border border-[#E5E7EB] select-none">
        <div className="flex items-center gap-1.5 font-sans text-xs">
          <button
            onClick={() => setActiveTab('markdown')}
            className={`px-3 py-1.5 rounded-[4px] transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'markdown'
                ? 'bg-[#F3F4F6] text-[#111827] font-medium'
                : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F9FAFB]'
            }`}
          >
            <FileText size={14} className={activeTab === 'markdown' ? 'text-[#111827]' : 'text-[#6B7280]'} />
            <span>PR review comment</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('sarif');
              handleLoadSarif();
            }}
            className={`px-3 py-1.5 rounded-[4px] transition-colors flex items-center gap-2 cursor-pointer ${
              activeTab === 'sarif'
                ? 'bg-[#F3F4F6] text-[#111827] font-medium'
                : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F9FAFB]'
            }`}
          >
            <Code2 size={14} className={activeTab === 'sarif' ? 'text-[#111827]' : 'text-[#6B7280]'} />
            <span>SARIF 2.1.0 (GitHub Code Scanning)</span>
          </button>
        </div>

        <div>
          {activeTab === 'markdown' ? (
            <button
              onClick={handleCopyMarkdown}
              className="px-3 py-1.5 text-xs font-medium text-[#111827] bg-white hover:bg-[#F9FAFB] border border-[#E5E7EB] rounded-[4px] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copied ? <Check size={13} className="text-[#111827]" /> : <Copy size={13} />}
              <span>{copied ? 'Copied' : 'Copy Markdown'}</span>
            </button>
          ) : (
            <button
              onClick={handleDownloadSarif}
              disabled={!sarifData}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#111827] hover:bg-[#1F2937] rounded-[4px] flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Download size={13} />
              <span>Download .sarif</span>
            </button>
          )}
        </div>
      </div>

      {/* Output Viewer */}
      {activeTab === 'markdown' ? (
        <div className="bg-white rounded-[4px] border border-[#E5E7EB] p-6 overflow-y-auto max-h-[600px]">
          <MarkdownHtmlRenderer markdown={analysis.markdown_report} />
        </div>
      ) : (
        <div className="bg-white rounded-[4px] border border-[#E5E7EB] overflow-hidden">
          {loadingSarif ? (
            <div className="text-center py-12 text-xs font-sans text-[#6B7280]">
              Generating SARIF 2.1.0 payload...
            </div>
          ) : (
            <pre className="text-xs font-mono text-[#111827] whitespace-pre-wrap leading-relaxed overflow-x-auto p-5 bg-[#FAFAFA] max-h-[600px]">
              {sarifData}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};
