import React from 'react';
import {Check, Info} from 'lucide-react';

export function StylesMatched({onChooseSource}: {onChooseSource?: () => void}) {
  return <div className="ai-match-status" role="status">
    <span className="ai-match-status-icon" aria-hidden="true"><Check size={15}/></span>
    <div>
      <strong>Styles match</strong>
      <p>No changes needed.</p>
      {onChooseSource && <button type="button" onClick={onChooseSource}>Choose another source</button>}
    </div>
  </div>;
}

export function StyleMatchNotice({title, children}: {title: string; children?: React.ReactNode}) {
  return <div className="ai-match-status ai-match-notice" role="status">
    <span className="ai-match-status-icon" aria-hidden="true"><Info size={15}/></span>
    <div><strong>{title}</strong>{children && <p>{children}</p>}</div>
  </div>;
}
