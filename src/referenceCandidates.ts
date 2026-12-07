import type {SemanticCandidate} from './semanticInterpretation';
import {distinctCandidates} from './gestureContext';
/** The displayed pills and chat count use this same deduplicated AI + local list. */
export function referenceCandidates(model:SemanticCandidate[],local:SemanticCandidate[]):SemanticCandidate[]{
 return distinctCandidates([...model,...local]);
}
