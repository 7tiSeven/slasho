import { useState } from 'react';
import type { MeetingMinutes } from '../types';
import TypeInText from './TypeInText';
import Cursor from './Cursor';

interface MomPanelProps {
  mom?: MeetingMinutes;
  onGenerate: () => Promise<void>;
  onExportMarkdown: () => Promise<void>;
  onExportJson: () => Promise<void>;
  isGenerating: boolean;
}

type TabType = 'summary' | 'decisions' | 'actions' | 'risks' | 'questions';

export default function MomPanel({
  mom,
  onGenerate,
  onExportMarkdown,
  onExportJson,
  isGenerating,
}: MomPanelProps) {
  const [activeTab, setActiveTab] = useState<TabType>('summary');

  const tabs: { id: TabType; label: string }[] = [
    { id: 'summary', label: 'Summary' },
    { id: 'decisions', label: 'Decisions' },
    { id: 'actions', label: 'Actions' },
    { id: 'risks', label: 'Risks' },
    { id: 'questions', label: 'Questions' },
  ];

  const renderConfidence = (confidence?: number) => {
    if (confidence === undefined) return null;
    const percentage = Math.round(confidence * 100);
    return (
      <span className="text-xs ml-2" style={{ color: 'var(--muted)' }}>
        ({percentage}%)
      </span>
    );
  };

  const renderContent = () => {
    if (!mom) {
      return (
        <div className="text-center p-8">
          <p style={{ color: 'var(--muted)' }}>
            No minutes generated yet.
            <br />
            Click Generate to create meeting minutes.
          </p>
        </div>
      );
    }

    switch (activeTab) {
      case 'summary':
        return (
          <div className="p-4">
            <TypeInText text={mom.summary} speed={30} />
          </div>
        );

      case 'decisions':
        return (
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {mom.decisions.length === 0 ? (
              <p className="p-4 text-center" style={{ color: 'var(--muted)' }}>
                No decisions identified.
              </p>
            ) : (
              mom.decisions.map((decision) => (
                <div key={decision.id} className="p-4">
                  <div className="flex items-start gap-2">
                    <span style={{ color: 'var(--accent)' }}>•</span>
                    <div className="flex-1">
                      <TypeInText text={decision.text} speed={30} />
                      {renderConfidence(decision.confidence)}
                      {decision.context && (
                        <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
                          {decision.context}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        );

      case 'actions':
        return (
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {mom.actionItems.length === 0 ? (
              <p className="p-4 text-center" style={{ color: 'var(--muted)' }}>
                No action items identified.
              </p>
            ) : (
              mom.actionItems.map((action) => (
                <div key={action.id} className="p-4">
                  <div className="flex items-start gap-2">
                    <span style={{ color: 'var(--accent)' }}>□</span>
                    <div className="flex-1">
                      <TypeInText text={action.text} speed={30} />
                      {renderConfidence(action.confidence)}
                      {action.assignee && (
                        <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
                          Assignee: {action.assignee}
                        </p>
                      )}
                      {action.dueDate && (
                        <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
                          Due: {action.dueDate}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        );

      case 'risks':
        return (
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {mom.risks.length === 0 ? (
              <p className="p-4 text-center" style={{ color: 'var(--muted)' }}>
                No risks identified.
              </p>
            ) : (
              mom.risks.map((risk) => (
                <div key={risk.id} className="p-4">
                  <div className="flex items-start gap-2">
                    <span
                      style={{
                        color:
                          risk.severity === 'high'
                            ? '#ef4444'
                            : risk.severity === 'medium'
                            ? '#f59e0b'
                            : 'var(--muted)',
                      }}
                    >
                      ⚠
                    </span>
                    <div className="flex-1">
                      <TypeInText text={risk.text} speed={30} />
                      {renderConfidence(risk.confidence)}
                      {risk.severity && (
                        <span
                          className="text-xs ml-2 px-1 border"
                          style={{
                            color:
                              risk.severity === 'high'
                                ? '#ef4444'
                                : risk.severity === 'medium'
                                ? '#f59e0b'
                                : 'var(--muted)',
                            borderColor:
                              risk.severity === 'high'
                                ? '#ef4444'
                                : risk.severity === 'medium'
                                ? '#f59e0b'
                                : 'var(--muted)',
                          }}
                        >
                          {risk.severity.toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        );

      case 'questions':
        return (
          <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {mom.openQuestions.length === 0 ? (
              <p className="p-4 text-center" style={{ color: 'var(--muted)' }}>
                No open questions identified.
              </p>
            ) : (
              mom.openQuestions.map((question) => (
                <div key={question.id} className="p-4">
                  <div className="flex items-start gap-2">
                    <span style={{ color: 'var(--accent)' }}>?</span>
                    <div className="flex-1">
                      <TypeInText text={question.text} speed={30} />
                      {renderConfidence(question.confidence)}
                      {question.context && (
                        <p className="text-xs mt-1" style={{ color: 'var(--muted)' }}>
                          {question.context}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        );
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b" style={{ borderColor: 'var(--border)' }}>
        <h2 className="text-lg font-semibold mb-4" style={{ color: 'var(--fg)' }}>
          MEETING MINUTES
          {isGenerating && (
            <span className="ml-2">
              <Cursor />
            </span>
          )}
        </h2>

        {/* Tabs */}
        <div className="flex gap-1 border-b" style={{ borderColor: 'var(--border)' }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="px-3 py-2 text-sm font-medium transition-colors duration-150"
              style={{
                color: activeTab === tab.id ? 'var(--accent)' : 'var(--muted)',
                borderBottom:
                  activeTab === tab.id ? '2px solid var(--accent)' : '2px solid transparent',
              }}
              aria-current={activeTab === tab.id ? 'page' : undefined}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">{renderContent()}</div>

      {/* Actions */}
      <div className="p-4 border-t space-y-2" style={{ borderColor: 'var(--border)' }}>
        <button
          onClick={onGenerate}
          disabled={isGenerating}
          className="w-full px-4 py-2 font-medium transition-all duration-150 disabled:opacity-50"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--bg)',
          }}
        >
          {isGenerating ? 'GENERATING...' : mom ? 'REGENERATE' : 'GENERATE'}
        </button>

        {mom && (
          <div className="flex gap-2">
            <button
              onClick={onExportMarkdown}
              className="flex-1 px-4 py-2 font-medium border transition-all duration-150"
              style={{
                borderColor: 'var(--accent)',
                color: 'var(--accent)',
              }}
            >
              EXPORT MD
            </button>
            <button
              onClick={onExportJson}
              className="flex-1 px-4 py-2 font-medium border transition-all duration-150"
              style={{
                borderColor: 'var(--accent)',
                color: 'var(--accent)',
              }}
            >
              EXPORT JSON
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
