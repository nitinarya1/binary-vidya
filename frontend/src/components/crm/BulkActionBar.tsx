'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface AgentOption {
  _id: string;
  name: string;
}

interface BulkActionBarProps {
  selectedCount: number;
  availableAgents: AgentOption[];
  onDeselectAll: () => void;
  onBulkAssign: (agentId: string, agentName: string) => Promise<void>;
  onBulkStatus: (status: string) => Promise<void>;
  onBulkDelete?: () => Promise<void>;
}

const STATUS_CHOICES = [
  { value: 'contacted', label: 'Contacted' },
  { value: 'interested', label: 'Interested' },
  { value: 'follow_up', label: 'Follow Up' },
  { value: 'converted', label: 'Converted' },
  { value: 'not_interested', label: 'Not Interested' },
  { value: 'no_answer', label: 'No Answer' },
];

export const BulkActionBar: React.FC<BulkActionBarProps> = ({
  selectedCount,
  availableAgents,
  onDeselectAll,
  onBulkAssign,
  onBulkStatus,
  onBulkDelete,
}) => {
  const [showAssignDropdown, setShowAssignDropdown] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [busy, setBusy] = useState(false);

  if (selectedCount === 0) return null;

  const handleAssign = async (agent: AgentOption) => {
    setShowAssignDropdown(false);
    setBusy(true);
    try {
      await onBulkAssign(agent._id, agent.name);
    } finally {
      setBusy(false);
    }
  };

  const handleStatus = async (status: string) => {
    setShowStatusDropdown(false);
    setBusy(true);
    try {
      await onBulkStatus(status);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bulk-bar" role="region" aria-label="Bulk actions">
      <span className="bulk-count">
        {selectedCount} selected
      </span>

      <div className="bulk-actions">
        {/* Assign */}
        <div className="bulk-menu-wrap">
          <button
            type="button"
            className="bulk-btn"
            disabled={busy}
            aria-expanded={showAssignDropdown}
            onClick={() => {
              setShowAssignDropdown(!showAssignDropdown);
              setShowStatusDropdown(false);
            }}
          >
            Assign to
            <ChevronDown size={13} />
          </button>

          {showAssignDropdown && (
            <div className="bulk-menu bulk-menu-scroll">
              <div className="bulk-menu-label">Counsellor</div>
              {availableAgents.map((ag) => (
                <button key={ag._id} type="button" className="bulk-menu-item" onClick={() => handleAssign(ag)}>
                  {ag.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Status */}
        <div className="bulk-menu-wrap">
          <button
            type="button"
            className="bulk-btn"
            disabled={busy}
            aria-expanded={showStatusDropdown}
            onClick={() => {
              setShowStatusDropdown(!showStatusDropdown);
              setShowAssignDropdown(false);
            }}
          >
            Set status
            <ChevronDown size={13} />
          </button>

          {showStatusDropdown && (
            <div className="bulk-menu">
              <div className="bulk-menu-label">Outcome</div>
              {STATUS_CHOICES.map((st) => (
                <button key={st.value} type="button" className="bulk-menu-item" onClick={() => handleStatus(st.value)}>
                  {st.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Delete */}
        {onBulkDelete && (
          <button
            type="button"
            className="bulk-btn bulk-btn-danger"
            disabled={busy}
            onClick={async () => {
              if (window.confirm(`Delete ${selectedCount} selected lead(s)? This cannot be undone.`)) {
                setBusy(true);
                try {
                  await onBulkDelete();
                } finally {
                  setBusy(false);
                }
              }
            }}
          >
            Delete ({selectedCount})
          </button>
        )}
      </div>

      <button type="button" className="bulk-clear" onClick={onDeselectAll}>
        Clear selection
      </button>

      <style jsx>{`
        .bulk-bar {
          position: fixed;
          bottom: 24px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 9000;
          display: flex;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
          max-width: calc(100vw - 32px);
          box-sizing: border-box;
          padding: 8px 12px 8px 16px;
          background: var(--bg-card);
          border: 1px solid var(--border-strong);
          border-radius: 10px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
          color: var(--text-main);
          font-size: 13px;
        }
        @media (max-width: 1023px) {
          .bulk-bar {
            bottom: 84px;
          }
        }
        .bulk-count {
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
        }
        .bulk-actions {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-wrap: wrap;
        }
        .bulk-menu-wrap {
          position: relative;
        }
        .bulk-btn {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          height: 32px;
          padding: 0 10px;
          border-radius: 8px;
          border: 1px solid var(--border-strong);
          background: var(--bg-card);
          color: var(--text-main);
          font-size: 13px;
          font-weight: 600;
          font-family: inherit;
          cursor: pointer;
          white-space: nowrap;
        }
        .bulk-btn:hover {
          background: var(--bg-subtle);
        }
        .bulk-btn:disabled {
          cursor: wait;
          opacity: 0.6;
        }
        .bulk-btn-danger {
          color: var(--error-text);
          border-color: var(--error-border);
        }
        .bulk-btn-danger:hover {
          background: var(--error-light);
        }
        .bulk-btn:focus-visible,
        .bulk-clear:focus-visible,
        .bulk-menu-item:focus-visible {
          outline: 2px solid var(--brand-primary);
          outline-offset: 2px;
        }
        .bulk-menu {
          position: absolute;
          bottom: 100%;
          left: 0;
          margin-bottom: 6px;
          min-width: 180px;
          padding: 4px;
          background: var(--bg-card);
          border: 1px solid var(--border-strong);
          border-radius: 8px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
        }
        .bulk-menu-scroll {
          max-height: 220px;
          overflow-y: auto;
        }
        .bulk-menu-label {
          font-size: 12px;
          color: var(--text-muted);
          padding: 6px 8px;
        }
        .bulk-menu-item {
          display: block;
          width: 100%;
          padding: 7px 8px;
          border: none;
          border-radius: 6px;
          background: transparent;
          color: var(--text-main);
          font-size: 13px;
          font-family: inherit;
          text-align: left;
          cursor: pointer;
        }
        .bulk-menu-item:hover {
          background: var(--bg-subtle);
        }
        .bulk-clear {
          background: none;
          border: none;
          padding: 4px;
          font-size: 13px;
          font-weight: 600;
          font-family: inherit;
          color: var(--brand-text);
          cursor: pointer;
          white-space: nowrap;
        }
        .bulk-clear:hover {
          text-decoration: underline;
        }
      `}</style>
    </div>
  );
};
