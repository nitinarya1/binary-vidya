'use client';

import React, { useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';

interface AgentOption {
  _id: string;
  name: string;
  team?: string;
  department?: string;
}

interface ClaimOrReassignCellProps {
  leadId: string;
  assignedTo?: string | null;
  assignedAgentName?: string;
  currentUserId: string;
  isSuperAdmin: boolean;
  availableAgents: AgentOption[];
  onClaim: (leadId: string) => Promise<void>;
  onReassign: (leadId: string, agentId: string, agentName: string) => Promise<void>;
}

export const ClaimOrReassignCell: React.FC<ClaimOrReassignCellProps> = ({
  leadId,
  assignedTo,
  assignedAgentName,
  currentUserId,
  isSuperAdmin,
  availableAgents,
  onClaim,
  onReassign,
}) => {
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const isAssignedToMe = assignedTo === currentUserId;

  const handleClaim = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setLoading(true);
    try {
      await onClaim(leadId);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAgent = async (agent: AgentOption, e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDropdown(false);
    setLoading(true);
    try {
      await onReassign(leadId, agent._id, agent.name);
    } finally {
      setLoading(false);
    }
  };

  const reassignToggle = isSuperAdmin && (
    <button
      type="button"
      onClick={() => setShowDropdown(!showDropdown)}
      style={{
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: 'var(--text-muted)',
        padding: '3px',
        borderRadius: '4px',
        display: 'flex',
        alignItems: 'center',
      }}
      title="Reassign to another counsellor"
      aria-label="Reassign to another counsellor"
      aria-expanded={showDropdown}
    >
      <ChevronDown size={13} />
    </button>
  );

  return (
    <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
      {!assignedTo || assignedTo === '' ? (
        <button
          type="button"
          onClick={handleClaim}
          disabled={loading}
          style={{
            height: '28px',
            padding: '0 10px',
            borderRadius: '6px',
            border: '1px solid var(--border-strong)',
            background: 'var(--bg-card)',
            color: 'var(--brand-text)',
            fontSize: '12.5px',
            fontWeight: 600,
            fontFamily: 'inherit',
            cursor: loading ? 'wait' : 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          {loading ? 'Claiming...' : 'Claim'}
        </button>
      ) : isAssignedToMe ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
          <span
            style={{
              padding: '1px 7px',
              borderRadius: '4px',
              background: 'var(--success-light)',
              border: '1px solid var(--success-border)',
              color: 'var(--success-text)',
              fontSize: '12px',
              fontWeight: 600,
              whiteSpace: 'nowrap',
            }}
          >
            You
          </span>
          {reassignToggle}
        </div>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
          <span
            style={{
              fontSize: '13px',
              color: 'var(--text-secondary)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              maxWidth: '110px',
              display: 'inline-block',
            }}
            title={assignedAgentName || 'Assigned'}
          >
            {assignedAgentName || 'Assigned'}
          </span>
          {reassignToggle}
        </div>
      )}

      {/* Reassign menu (super admin only) */}
      {showDropdown && isSuperAdmin && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            zIndex: 100,
            marginTop: '4px',
            background: 'var(--bg-card)',
            borderRadius: '8px',
            border: '1px solid var(--border-strong)',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
            minWidth: '180px',
            maxHeight: '220px',
            overflowY: 'auto',
            padding: '4px',
          }}
        >
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', padding: '6px 8px' }}>Reassign to</div>
          {availableAgents.map((ag) => (
            <button
              type="button"
              key={ag._id}
              onClick={(e) => handleSelectAgent(ag, e)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '7px 8px',
                borderRadius: '6px',
                border: 'none',
                background: ag._id === assignedTo ? 'var(--bg-subtle)' : 'transparent',
                color: 'var(--text-main)',
                fontSize: '13px',
                fontWeight: ag._id === assignedTo ? 600 : 400,
                fontFamily: 'inherit',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <span>{ag.name}</span>
              {ag._id === assignedTo && <Check size={13} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
