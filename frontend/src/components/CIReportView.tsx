import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { AnalysisResult } from '../types';
import { fetchScanSarif } from '../api/client';
import { Download, Copy, Check, FileText, Code2 } from 'lucide-react';

interface CIReportViewProps {
  analysis: AnalysisResult;
}

const markdownComponents = {
  h1: (props: React.ComponentProps<'h1'>) => <h1 className="report-h1" {...props} />,
  h2: (props: React.ComponentProps<'h2'>) => <h2 className="report-h2" {...props} />,
  h3: (props: React.ComponentProps<'h3'>) => <h3 className="report-h3" {...props} />,
  h4: (props: React.ComponentProps<'h4'>) => <h4 className="report-h4" {...props} />,
  p: (props: React.ComponentProps<'p'>) => <p className="report-paragraph" {...props} />,
  ul: (props: React.ComponentProps<'ul'>) => <ul className="report-list report-list-unordered" {...props} />,
  ol: (props: React.ComponentProps<'ol'>) => <ol className="report-list report-list-ordered" {...props} />,
  li: (props: React.ComponentProps<'li'>) => <li className="report-list-item" {...props} />,
  blockquote: (props: React.ComponentProps<'blockquote'>) => <blockquote className="report-quote" {...props} />,
  hr: () => <hr className="report-rule" />,
  pre: (props: React.ComponentProps<'pre'>) => <pre className="report-code-block" {...props} />,
  code: ({ className, ...props }: React.ComponentProps<'code'>) => (
    <code className={className ? `report-code ${className}` : 'report-inline-code'} {...props} />
  ),
  table: (props: React.ComponentProps<'table'>) => (
    <div className="report-table-scroll"><table className="report-table" {...props} /></div>
  ),
  th: (props: React.ComponentProps<'th'>) => <th className="report-table-heading" {...props} />,
  td: (props: React.ComponentProps<'td'>) => <td className="report-table-cell" {...props} />,
  a: ({ href, ...props }: React.ComponentProps<'a'>) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="report-link" {...props} />
  ),
};

const MarkdownHtmlRenderer: React.FC<{ markdown: string }> = ({ markdown }) => (
  <article className="markdown-report">
    <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]} components={markdownComponents}>
      {markdown}
    </ReactMarkdown>
  </article>
);

export const CIReportView: React.FC<CIReportViewProps> = ({ analysis }) => {
  const [activeTab, setActiveTab] = useState<'markdown' | 'sarif'>('markdown');
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [sarifData, setSarifData] = useState<string | null>(null);
  const [loadingSarif, setLoadingSarif] = useState(false);

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(analysis.markdown_report);
      setCopyError(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
      setCopyError(true);
      setTimeout(() => setCopyError(false), 3000);
    }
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
              <span>{copyError ? 'Copy failed' : copied ? 'Copied' : 'Copy Markdown'}</span>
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
