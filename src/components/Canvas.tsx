import {referenceInkPaths} from '../referenceInk';
import type {ReferenceChatMessage} from '../referenceChat';
import ReferenceInterpretationPanel from './ReferenceInterpretationPanel';
import {rebaseMembershipInterpretation} from '../referenceInterpretations';
import {membershipCursor} from '../membershipCursor';
import ReferenceMembershipOutlines from './ReferenceMembershipOutlines';
import {initialMembership,activeExampleIds,membershipFor,resolveMembership,resolveInterpretationMembership,editMembership,confirmMembership,validReferenceIds,membershipCanvasTarget} from '../referenceMembership';
import {layerPath} from '../selectionInteraction';
import {useDraggablePanel} from '../useDraggablePanel';
import CanvasFrameLabels from './CanvasFrameLabels';
import ProductIllustration from './ProductIllustration';
import MockSymbol,{isMockSymbol} from './MockSymbol';
import {wrapsMockText,mockContentPadding,mockFontSize} from '../mockPresentation';
import {previewSpotlightNodes} from '../previewSpotlight';
import ReferenceActions from './ReferenceActions';
import {appendGestureSamples,isSmartGestureStroke} from '../gestureSamples';
import {canvasSelectionTarget,nestedSelection,mergeLayerSelection,canvasMarqueeTargets,isSelectionDrag,pickSourceTarget} from '../selectionInteraction';
import {toolDragIntent,moveTargets,movePositions,Positions} from '../toolInteraction';
import {useSemanticSuggestions} from '../useSemanticSuggestions';
import {PANEL_SCOPES,scopeElements,scopeScreens,gestureTouched} from '../gestureContext';
import {closeSmartGesture,smartGestureEvidence} from '../smartGesture';
import {selectionOptionLabel} from '../semanticSuggestionPresentation';
import { selectionActionLayout, INTERPRETATION_PANEL_WIDTH } from '../selectionActionLayout';
import React, { useRef, useState, useEffect, useLayoutEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import GestureInk from './GestureInk';
import TouchedOutlines,{TouchedPhase} from './TouchedOutlines';
import {readingOrder,spreadDelays,rectOutlinePoints,jitterCopies,idSeed,inkPathD} from '../gestureInk';
import {useBoil} from '../useBoil';
import {roots as referenceRoots} from '../editing';
import { Point, UIElement, ToolMode, SelectionState, InferredReference, Interpretation, ScopeLevel } from '../types';
import ReferencePins from './ReferencePins';
import { ReferenceIntent, SharedReference } from '../collaboration';
import { fitBounds,zoomAtPoint } from '../workspace';
import { getBoundingBox, rectIntersect,inferSelection } from '../utils';
import {X} from 'lucide-react';

type PanelScope=typeof PANEL_SCOPES[number];
interface CanvasProps {
  shareMode?:boolean;onSelectionCommitted?:(selection:InferredReference)=>void;
  previewSpotlightIds?:string[];
  onMoveEnd:()=>void;
  pickingSource:boolean;
  sourceId:string|null;
  hoveredSourceId?:string|string[]|null;
  onPickSource:(id:string)=>void;
  shareLabel:string;
  sharing:boolean;
  inspectorOpen?:boolean;
  onSelectionStart:()=>void;
  onMove:(positions:Positions)=>void;
  onResearchEvent: (type:string,details?:{ids?:string[];method?:string})=>void;
  sharedReferences: SharedReference[];
  activeSharedId: string | null;
  onOpenShared: (id:string)=>void;
  toolMode: ToolMode;
  setToolMode: (mode: ToolMode) => void;
  selectionState: SelectionState;
  setSelectionState: (state: SelectionState) => void;
  inferredRef: InferredReference | null;
  setInferredRef: (ref: InferredReference | null) => void;
  onCompare:()=>void;
  onInterpretationConfirmed:()=>void;
  compareOwn?:boolean;
  compareReady:boolean;
  compareHint:string;
  onAcceptReference: (intent?:ReferenceIntent) => void;
  nodes: UIElement[];
  transform: { x: number; y: number; scale: number };
  setTransform: React.Dispatch<React.SetStateAction<{ x: number; y: number; scale: number }>>;
}

export default function Canvas({
  shareMode=false,onSelectionCommitted,previewSpotlightIds=[],onMoveEnd,pickingSource,sourceId,hoveredSourceId,onPickSource,shareLabel, sharing,inspectorOpen=false,onSelectionStart,onMove,onCompare,onInterpretationConfirmed,compareOwn=false,compareReady,compareHint,
  toolMode,
  setToolMode,
  selectionState,
  setSelectionState,
  inferredRef:confirmedRef,
  setInferredRef,
  onAcceptReference,
  nodes,
  transform,
  setTransform, onResearchEvent, sharedReferences, activeSharedId, onOpenShared
}: CanvasProps) {
  const [draftRef,setDraftRef]=useState<InferredReference|null>(null);
  const [activeInterpretation,setActiveInterpretation]=useState<Interpretation|null>(null);
  const additiveBase=useRef<string[]>([]);
  const inferredRef=draftRef||confirmedRef;
  const membership=inferredRef?membershipFor(inferredRef,nodes):null;
  const [focusedMemberId,setFocusedMemberId]=useState<string|null>(null);
  const pendingScopeFit=useRef(false);
  const membershipPointer=useRef<{id:string|null;pointerId:number;start:Point;shift:boolean;moved:boolean;screenPoints:Point[];path:Point[];lastSampleTime:number}|null>(null);
  const pendingInterpretation=useRef<string|null>(null);
  const mergeGestureIds=(ids:string[])=>[...new Set([...additiveBase.current,...ids])];
  const [adjustOpen,setAdjustOpen]=useState(false);
  const [gesturePaths,setGesturePaths]=useState<Point[][]>([]);
  const gestureEvidence=useRef<string[]>([]);
  const [chatInput,setChatInput]=useState('');
  const [gestureNotice,setGestureNotice]=useState('');
  const [referenceChat,setReferenceChat]=useState<ReferenceChatMessage[]>([]);
  const chatRequest=useRef(0);
  const clearReferenceChat=()=>{chatRequest.current++;setReferenceChat([]);setInkReading(false);ai.reset();};
  const [inkReading,setInkReading]=useState(false);
  const evidenceIds=membership?activeExampleIds(membership,nodes):inferredRef?.exemplarIds||[];
  const ai=useSemanticSuggestions(inferredRef?{...inferredRef,selectedIds:evidenceIds,exemplarIds:evidenceIds}:null,nodes);
  const chatContext=useRef(ai.key);chatContext.current=ai.key;
  const reducedMotion=!!useReducedMotion();
  // Gesture completion and scope changes expose local interpretations.
  useEffect(()=>{if(selectionState==='idle'){additiveBase.current=[];setHoveredInterpretation(null);setDraftRef(null);setActiveInterpretation(null);setAdjustOpen(false);setCurrentPath([]);setGesturePaths([]);clearReferenceChat();}},[selectionState]);
  useEffect(()=>{if(inferredRef){setHoveredInterpretation(null);}},[inferredRef]);
  const containerRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ width: 800, height: 600 });
  const [actionSurface,setActionSurface]=useState<HTMLDivElement|null>(null);
  // Each new selection remounts the toolbar so it bounces in again while the old one pops out.
  // Refs are stable per toolbar key, and an exiting toolbar never clears the newer one's surface.
  // After expanding or collapsing from the toggle, keep keyboard focus on it in the new toolbar.
  const refocusToggle=useRef(false);
  const activeSurfaceKey=useRef(''),surfaceRefs=useRef(new Map<string,(el:HTMLDivElement|null)=>void>());
  const surfaceRef=(key:string)=>{let ref=surfaceRefs.current.get(key);if(!ref){ref=el=>{if(el){activeSurfaceKey.current=key;setActionSurface(el);if(refocusToggle.current){refocusToggle.current=false;(el.querySelector('[aria-label="Adjust interpretation"]') as HTMLButtonElement|null)?.focus({preventScroll:true});}}else{surfaceRefs.current.delete(key);if(activeSurfaceKey.current===key)setActionSurface(null);}};surfaceRefs.current.set(key,ref);}return ref;};
  const [actionPosition,setActionPosition]=useState({left:8,top:8});
  const [pinChooserOpen, setPinChooserOpen] = useState(false);
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setViewport({ width: el.clientWidth, height: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const [isPanning, setIsPanning] = useState(false);
  const [isSpacePressed, setIsSpacePressed] = useState(false);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const pendingPointer=useRef<{id:number;start:Point;screenStart:Point;screenPoints:Point[];path:Point[];lastSampleTime:number;node:UIElement|null;rawNodeId:string|null;shift:boolean;deep:boolean;previous:InferredReference|null;dragging:boolean;tool:ToolMode;moveNodes:UIElement[]}|null>(null);
  const lastLayerClick=useRef<{id:string;at:number;point:Point}|null>(null);
  // Source picking: the last pick (so a double-click can drill into it) and the object a click would pick.
  const lastPick=useRef<{id:string;at:number;point:Point;picked:string|null}|null>(null);
  const [pickHoverId,setPickHoverId]=useState<string|null>(null);
  useEffect(()=>{if(!pickingSource)setPickHoverId(null);},[pickingSource]);
  const [movingIds,setMovingIds]=useState<string[]>([]);
  const panPoint=useRef<Point|null>(null);
  // Gesture & Marquee Path
  const [currentPath, setCurrentPath] = useState<Point[]>([]);
  const [rectStart, setRectStart] = useState<Point | null>(null);
  // Beat 1: layers the stroke has crossed so far, checked at most once per animation frame.
  const [caughtIds,setCaughtIds]=useState<string[]>([]);
  const caughtPath=useRef<Point[]>([]),caughtFrame=useRef(0);
  useEffect(()=>{
    if(selectionState!=='drawing'){caughtPath.current=[];cancelAnimationFrame(caughtFrame.current);caughtFrame.current=0;setCaughtIds(ids=>ids.length?[]:ids);return;}
    caughtPath.current=currentPath;
    if(caughtFrame.current)return;
    caughtFrame.current=requestAnimationFrame(()=>{
      caughtFrame.current=0;const path=caughtPath.current;if(path.length<2)return;
      const touched=referenceRoots(gestureTouched(path,nodes),nodes).map(n=>n.id);
      setCaughtIds(prev=>{const added=touched.filter(id=>!prev.includes(id));return added.length?[...prev,...added]:prev;});
    });
  },[currentPath,selectionState,nodes]);
  useEffect(()=>()=>cancelAnimationFrame(caughtFrame.current),[]);

  // Candidate previews are separate from the confirmed reference.
  const [hoveredInterpretation, setHoveredInterpretation] = useState<Interpretation | null>(null);
  // Scope segment under the pointer; outlines that area on the canvas.
  const [hoveredScope,setHoveredScope]=useState<PanelScope|null>(null);
  const [clicksCounter, setClicksCounter] = useState(0);

  // Keyboard navigation & shortcuts (Figma standard)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, button, summary, [role=dialog], .comparison-inspector, [contenteditable=true]')) return;

      if((e.metaKey||e.ctrlKey||e.altKey)&&!['a','A'].includes(e.key))return;
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setIsSpacePressed(true);
      }
      if (e.key === 'v' || e.key === 'V') {
        handlePointerCancel();
        setToolMode('pointer');
      }
      if (e.key === 's' || e.key === 'S') {
        handlePointerCancel();setToolMode('pointer');
      }
      if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&(e.key==='g'||e.key==='G')){handlePointerCancel();setToolMode('reference');}
      if (e.key === 'h' || e.key === 'H') {
        handlePointerCancel();
        setToolMode('pan');
      }
      if (e.key === 'Escape') {
        if(pendingPointer.current||panPoint.current){handlePointerCancel();return;}
        if(draftRef){cancelMembership();return;}
        setHoveredInterpretation(null);
        setSelectionState('idle');
        setDraftRef(null);setActiveInterpretation(null);setInferredRef(null);
        setCurrentPath([]);

        setClicksCounter(0);
      }
      // Cmd+A / Ctrl+A: Select all selectable layers
      if ((e.metaKey || e.ctrlKey) && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        const parent=confirmedRef?.selectedIds.length===1?nodes.find(n=>n.id===confirmedRef.selectedIds[0])?.parent:undefined;
        const allSelectable = nodes.filter(n => !n.library && n.type !== 'screen' && (parent?n.parent===parent:nodes.find(p=>p.id===n.parent)?.type==='screen')).map(n => n.id);
        setInferredRef({
          selectedIds: allSelectable,
          exemplarIds: allSelectable,
          label: `All ${allSelectable.length} layers`,
          scope: 'document',
          selectionMethod: 'conventional',
          clicksCount: clicksCounter + 1
        });
        setSelectionState('preview');
      }
      if(e.key==='Enter'){if(activeInterpretation){e.preventDefault();commitInterpretation(activeInterpretation);}else if(!draftRef&&confirmedRef){e.preventDefault();const ids=nestedSelection(confirmedRef.selectedIds,nodes,e.shiftKey?'parent':'children');setInferredRef({...confirmedRef,selectedIds:ids,exemplarIds:ids,selectionMethod:'conventional',label:`${ids.length} layers selected`});setSelectionState('preview');}}
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if((e.metaKey||e.ctrlKey||e.altKey)&&!['a','A'].includes(e.key))return;
      if (e.code === 'Space') {
        setIsSpacePressed(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [selectionState, onAcceptReference, setToolMode, nodes, clicksCounter,draftRef,activeInterpretation,confirmedRef]);

  // Wheel handling: zoom and pan
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        // Zoom
        const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
        setTransform(prev => {
          const rect = el.getBoundingClientRect();
          return zoomAtPoint(prev, zoomFactor, e.clientX - rect.left, e.clientY - rect.top);
        });
      } else {
        // Pan
        setTransform(prev => ({
          ...prev,
          x: prev.x - e.deltaX,
          y: prev.y - e.deltaY
        }));
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [setTransform]);

  // Coordinate transformation from screen to canvas space
  const getCanvasCoords = (e: Pick<React.PointerEvent,'clientX'|'clientY'>): Point => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (e.clientX - rect.left - transform.x) / transform.scale,
      y: (e.clientY - rect.top - transform.y) / transform.scale
    };
  };

  // One Select interaction: decide click versus drag only after movement/release.
  const handleNodePointerDown=(e:React.PointerEvent,node:UIElement|null)=>{e.stopPropagation();handlePointerDown(e,node);};
  const handlePointerDown=(e:React.PointerEvent,node:UIElement|null=null)=>{
    if(e.button!==0&&e.button!==1)return;
    if(pendingPointer.current||panPoint.current)return;
    if(e.button===1||isSpacePressed||toolMode==='pan'){
      setIsPanning(true);panPoint.current={x:e.clientX,y:e.clientY};containerRef.current?.setPointerCapture(e.pointerId);return;
    }
    setGestureNotice('');
    if(toolMode==='reference'&&!pickingSource){
      cancelAnimationFrame(hoverAnimation.current);hoverCameraOrigin.current=null;
      setHoveredInterpretation(null);setHoveredScope(null);
    }
    const recentPick=lastPick.current,doublePick=!!(node&&recentPick&&recentPick.id===node.id&&e.timeStamp-recentPick.at<500&&Math.hypot(e.clientX-recentPick.point.x,e.clientY-recentPick.point.y)<6);
    if(pickingSource||doublePick){
      if(node){const target=pickSourceTarget(node.id,nodes,{deep:e.metaKey||e.ctrlKey,drill:doublePick,current:doublePick?recentPick!.picked:sourceId,selected:confirmedRef?.selectedIds||[]});if(target)onPickSource(target.id);lastPick.current=doublePick?null:{id:node.id,at:e.timeStamp,point:{x:e.clientX,y:e.clientY},picked:target?.id||null};}
      return;
    }
    if((draftRef&&activeInterpretation||toolMode==='reference'&&!draftRef&&confirmedRef?.membership)&&node&&node.type!=='screen'&&!node.library&&!shareMode){
      const hit=membershipCanvasTarget(node.id,membership!,activeInterpretation?.selectedIds||confirmedRef?.activeInterpretation?.selectedIds||confirmedRef?.selectedIds||[],nodes,{deep:e.metaKey||e.ctrlKey,extend:e.shiftKey});
      e.preventDefault();membershipPointer.current={id:hit?.id??null,pointerId:e.pointerId,start:{x:e.clientX,y:e.clientY},shift:e.shiftKey,moved:false,screenPoints:[{x:e.clientX,y:e.clientY}],path:[getCanvasCoords(e)],lastSampleTime:e.timeStamp};
      containerRef.current?.setPointerCapture(e.pointerId);return;
    }
    lastPick.current=null;
    if(node?.library&&toolMode==='pointer'){commitClick(node,false,inferredRef);return;}
    if(toolMode!=='reference'||!e.shiftKey){
      additiveBase.current=[];
      setGesturePaths([]);clearReferenceChat();
      setDraftRef(null);setActiveInterpretation(null);
    }
    setHoveredInterpretation(null);
    const rawNodeId=node?.id||null;
    if(node&&toolMode==='pointer')node=canvasSelectionTarget(node.id,nodes,confirmedRef?.selectedIds||[],{deep:e.metaKey||e.ctrlKey,extend:e.shiftKey})||node;
    const start=getCanvasCoords(e),screenStart={x:e.clientX,y:e.clientY};
    pendingPointer.current={id:e.pointerId,start,screenStart,screenPoints:[screenStart],path:[start],lastSampleTime:e.timeStamp,node,rawNodeId,shift:e.shiftKey,deep:e.metaKey||e.ctrlKey,previous:confirmedRef,dragging:false,tool:toolMode,moveNodes:[]};
    containerRef.current?.setPointerCapture(e.pointerId);
  };
  // Capture hardware updates without waiting for React rendering or pointermove
  // dispatch. Fast loops can finish between two animation frames.
  useEffect(()=>{
    const element=containerRef.current;if(!element)return;
    const capture=(event:PointerEvent)=>{const pending=pendingPointer.current,member=membershipPointer.current;if(pending?.id===event.pointerId)appendGestureSamples(pending,event,getCanvasCoords);else if(member?.pointerId===event.pointerId)appendGestureSamples(member,event,getCanvasCoords);};
    element.addEventListener('pointerrawupdate',capture);
    return()=>element.removeEventListener('pointerrawupdate',capture);
  },[transform.x,transform.y,transform.scale]);
  const promoteMembershipGesture=(click:NonNullable<typeof membershipPointer.current>)=>{
    membershipPointer.current=null;
    pendingPointer.current={id:click.pointerId,start:click.path[0],screenStart:click.start,screenPoints:[...click.screenPoints],path:[...click.path],lastSampleTime:click.lastSampleTime,node:null,rawNodeId:null,shift:click.shift,deep:false,previous:confirmedRef,dragging:false,tool:'reference',moveNodes:[]};
    if(!click.shift){additiveBase.current=[];setGesturePaths([]);setDraftRef(null);setActiveInterpretation(null);clearReferenceChat();}
  };
  const handlePointerMove=(e:React.PointerEvent)=>{
    if(membershipPointer.current){
      const click=membershipPointer.current;
      appendGestureSamples(click,e.nativeEvent,getCanvasCoords);
      if(!isSmartGestureStroke(click.screenPoints))return;
      click.moved=true;
      if(toolMode!=='reference')return;
      promoteMembershipGesture(click);
    }
    if(panPoint.current){const previous=panPoint.current;panPoint.current={x:e.clientX,y:e.clientY};setTransform(t=>({...t,x:t.x+e.clientX-previous.x,y:t.y+e.clientY-previous.y}));return;}
    const pending=pendingPointer.current;if(!pending||pending.id!==e.pointerId)return;
    appendGestureSamples(pending,e.nativeEvent,getCanvasCoords);
    const intent=shareMode&&pending.tool==='pointer'?'box':toolDragIntent(pending.tool,!!pending.node,pending.shift);
    if(!pending.dragging&&(pending.tool==='reference'?isSmartGestureStroke(pending.screenPoints):isSelectionDrag(pending.screenStart,pending.screenPoints))){
      onSelectionStart();lastLayerClick.current=null;pending.dragging=true;
      if(intent==='move'){pending.moveNodes=moveTargets(nodes,pending.node!.id,pending.previous?.selectedIds||[]);setMovingIds(pending.previous?.selectedIds.includes(pending.node!.id)?pending.previous.selectedIds:[pending.node!.id]);}
    }
    if(pending.dragging){
      if(intent==='move'){setSelectionState('moving');setCurrentPath([]);const end=pending.path[pending.path.length-1];onMove(movePositions(pending.moveNodes,{x:end.x-pending.start.x,y:end.y-pending.start.y},nodes));}
      else {setSelectionState(intent==='box'?'rect-selecting':'drawing');setRectStart(pending.start);setCurrentPath(intent==='box'?[pending.start,pending.path[pending.path.length-1]]:[...pending.path]);}
    }

  };
  useEffect(()=>{
    handlePointerCancel();
    additiveBase.current=[];setGesturePaths([]);
    setDraftRef(null);setActiveInterpretation(null);setAdjustOpen(false);
    if(draftRef)setSelectionState(confirmedRef?'preview':'idle');
  },[toolMode]);
  const commitClick=(node:UIElement|null,shift:boolean,previous:InferredReference|null)=>{
    setAdjustOpen(false);onSelectionStart();setHoveredInterpretation(null);
    if(!node){if(!shift){setInferredRef(null);setSelectionState('idle');}return;}
    const count=clicksCounter+1;setClicksCounter(count);
    const ids=mergeLayerSelection(previous?.selectedIds||[],node.id,nodes,shift);
    if(!ids.length){setInferredRef(null);setSelectionState('idle');return;}
    const committed:InferredReference={selectedIds:ids,exemplarIds:ids,label:ids.length===1?nodes.find(n=>n.id===ids[0])!.label:`${ids.length} layers selected`,...(ids.length===1?{matchingRole:nodes.find(n=>n.id===ids[0])?.role,matchingComponent:nodes.find(n=>n.id===ids[0])?.component}:{}),scope:'exemplars',selectionMethod:'conventional',clicksCount:count};
    setInferredRef(committed);
    onSelectionCommitted?.(committed);
    setSelectionState('preview');
  };
  const handlePointerCancel=()=>{
    membershipPointer.current=null;
    const active=!!pendingPointer.current||!!panPoint.current||selectionState==='drawing'||selectionState==='rect-selecting'||selectionState==='interpreting';
    const pending=pendingPointer.current;if(pending?.moveNodes.length)onMove(Object.fromEntries(pending.moveNodes.map(n=>[n.id,{x:n.x,y:n.y}])));setMovingIds([]);onMoveEnd();
    pendingPointer.current=null;panPoint.current=null;setIsPanning(false);setCurrentPath([]);setRectStart(null);
    if(active)setSelectionState(inferredRef?'preview':'idle');
  };
  useEffect(()=>{const blur=()=>{setIsSpacePressed(false);handlePointerCancel();};window.addEventListener('blur',blur);return()=>window.removeEventListener('blur',blur);},[inferredRef,selectionState]);
  const handlePointerUp=(e:React.PointerEvent)=>{
    if(membershipPointer.current){
      const click=membershipPointer.current;
      appendGestureSamples(click,e.nativeEvent,getCanvasCoords);
      if(toolMode==='reference'&&isSmartGestureStroke(click.screenPoints))promoteMembershipGesture(click);
      else {membershipPointer.current=null;if(containerRef.current?.hasPointerCapture(e.pointerId))containerRef.current.releasePointerCapture(e.pointerId);
        if(!click.moved&&click.id){setFocusedMemberId(click.id);toggleMember(click.id,!(currentMembership?.selectedIds||confirmedRef?.selectedIds||[]).includes(click.id));}return;}
    }

    if(panPoint.current){panPoint.current=null;setIsPanning(false);if(containerRef.current?.hasPointerCapture(e.pointerId))containerRef.current.releasePointerCapture(e.pointerId);return;}
    const pending=pendingPointer.current;if(!pending||pending.id!==e.pointerId)return;
    pendingPointer.current=null;
    appendGestureSamples(pending,e.nativeEvent,getCanvasCoords);
    const end=getCanvasCoords(e);
    if(containerRef.current?.hasPointerCapture(e.pointerId))containerRef.current.releasePointerCapture(e.pointerId);
    setCurrentPath([]);setRectStart(null);
    if(pending.tool!=='reference'&&!isSelectionDrag(pending.screenStart,pending.screenPoints)){
      if(pending.tool==='pointer'){const last=lastLayerClick.current;const double=last&&pending.rawNodeId===last.id&&e.timeStamp-last.at<500&&Math.hypot(e.clientX-last.point.x,e.clientY-last.point.y)<6;const target=double&&pending.rawNodeId?canvasSelectionTarget(pending.rawNodeId,nodes,pending.previous?.selectedIds||[],{drill:true,deep:pending.deep}):pending.node;commitClick(target||null,pending.shift,pending.previous);lastLayerClick.current=!double&&pending.rawNodeId?{id:pending.rawNodeId,at:e.timeStamp,point:{x:e.clientX,y:e.clientY}}:null;}
      return;
    }
    if(!pending.dragging){onSelectionStart();lastLayerClick.current=null;}
    const intent=shareMode&&pending.tool==='pointer'?'box':toolDragIntent(pending.tool,!!pending.node,pending.shift);
    if(intent==='move'){
      const snapshot=pending.moveNodes.length?pending.moveNodes:moveTargets(nodes,pending.node!.id,pending.previous?.selectedIds||[]);
      onMove(movePositions(snapshot,{x:end.x-pending.start.x,y:end.y-pending.start.y},nodes));setMovingIds([]);onMoveEnd();onResearchEvent('object_move');
      if(!pending.previous?.selectedIds.includes(pending.node!.id))commitClick(pending.node,false,pending.previous);else setSelectionState('preview');return;
    }
    if(intent==='box'){
      const r={x:Math.min(pending.start.x,end.x),y:Math.min(pending.start.y,end.y),w:Math.abs(end.x-pending.start.x),h:Math.abs(end.y-pending.start.y)};
      const hitIds=canvasMarqueeTargets(nodes.filter(n=>!n.library&&n.type!=='screen'&&rectIntersect(n,r)).map(n=>n.id),nodes,pending.previous?.selectedIds||[],pending.deep);
      const ids=[...new Set([...(pending.shift?(pending.previous?.selectedIds||[]):[]),...hitIds])];
      const count=clicksCounter+1;setClicksCounter(count);
      const committed:InferredReference|null=ids.length?{selectedIds:ids,exemplarIds:ids,label:`${ids.length} layers selected`,scope:'exemplars',selectionMethod:'conventional',clicksCount:count}:null;setInferredRef(committed);setSelectionState(ids.length?'preview':'idle');if(committed)onSelectionCommitted?.(committed);return;
    }
    onResearchEvent('gesture_attempt');

    const closedPath=closeSmartGesture(pending.path);
    const inkPath=pending.path.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y));
    setGesturePaths(paths=>pending.shift?[...paths,inkPath]:[inkPath]);
    const tappedLayer=!isSmartGestureStroke(pending.screenPoints)&&pending.node
      ?canvasSelectionTarget(pending.node.id,nodes,[],{deep:pending.deep}):undefined;
    const touched=tappedLayer?[tappedLayer.id]:smartGestureEvidence(closedPath,nodes,transform.scale,28);
    const results=touched.length?inferSelection(closedPath,nodes):[];
    const first=results[0]||{id:'touched',label:`${touched.length} touched layers`,description:'Directly touched layers',reasoning:'Direct gesture coverage',selectedIds:touched,exemplarIds:touched,inferredIds:[],scope:'exemplars' as const,confidence:'medium' as const};
    const base=pending.shift?(activeInterpretation?.selectedIds??inferredRef?.selectedIds??[]):[];
    additiveBase.current=[...base];
    clearReferenceChat();setInkReading(true);setChatInput('');
    const evidence=touched.length?touched:first.selectedIds;
    gestureEvidence.current=[...new Set([...(pending.shift?membership?.touchedIds||[]:[]),...initialMembership(evidence,nodes).touchedIds])];
    setDraftRef({selectedIds:mergeGestureIds(evidence),exemplarIds:evidence,label:'Gesture reference',scope:'exemplars',selectionMethod:'smart-ref',membership:pending.shift&&membership?{...membership,touchedIds:[...new Set([...membership.touchedIds,...initialMembership(evidence,nodes).touchedIds])]}:initialMembership(evidence,nodes)});
    setActiveInterpretation(null);setSelectionState('disambiguating');setAdjustOpen(true);onResearchEvent('gesture_interpreted');
    setCurrentPath([]);
  };

  const commitInterpretation=(interp:Interpretation,record=true)=>{
    if(!inferredRef)return;
    let selection:InferredReference;
    try{selection=confirmMembership({...inferredRef,membership:membershipFor(inferredRef,nodes)},interp,nodes);}catch(error){setGestureNotice((error as Error).message);return;}
    if(ai.loading)setReferenceChat(previous=>[...previous,{role:'assistant',text:'Refinement stopped. Using your selected interpretation.'}]);
    chatRequest.current++;ai.cancel();setInkReading(false);additiveBase.current=[];setDraftRef(null);setActiveInterpretation(null);setInferredRef(selection);
    if(record){onResearchEvent('interpretation_choice',{ids:[...selection.selectedIds],method:selection.selectionMethod});setAdjustOpen(false);onInterpretationConfirmed();}setHoveredInterpretation(null);setSelectionState('preview');
  };
  const updateMembership=(next:ReturnType<typeof initialMembership>)=>{
    if(!inferredRef||!membership)return;
    const previous=activeInterpretation||confirmedRef?.activeInterpretation;
    if(!previous)return;
    const evidenceChanged=activeExampleIds(next,nodes).join('|')!==activeExampleIds(membership,nodes).join('|');
    if(evidenceChanged)additiveBase.current=[];
    const interpretation=evidenceChanged&&!previous.id.startsWith('intent-')?rebaseMembershipInterpretation(next,previous,nodes):previous;
    if(draftRef){setDraftRef({...draftRef,membership:next});setActiveInterpretation(interpretation);}
    else {
      const resolved=resolveInterpretationMembership(next,interpretation.selectedIds,interpretation,nodes);
      // Empty membership remains editable but cannot enter a transformation.
      const selection=resolved.selectedIds.length?confirmMembership({...inferredRef,membership:next},interpretation,nodes):{...inferredRef,selectedIds:[],exemplarIds:[],membership:next,activeInterpretation:interpretation};
      setInferredRef(selection);setSelectionState('preview');
    }
    setHoveredInterpretation(null);
  };
  const toggleMember=(id:string,include:boolean)=>{
    if(!membership)return;
    setInkReading(false);
    updateMembership(editMembership(membership,id,include,nodes));
    setGestureNotice('');setFocusedMemberId(id);
    onResearchEvent(include?'reference_member_included':'reference_member_excluded',{ids:[id]});
  };
  const cancelMembership=()=>{chatRequest.current++;ai.cancel();setInkReading(false);setDraftRef(null);setActiveInterpretation(null);setHoveredInterpretation(null);setFocusedMemberId(null);setAdjustOpen(false);setSelectionState(confirmedRef?'preview':'idle');};

  const handleScopeChange=(scope:ScopeLevel)=>{if(!inferredRef||inferredRef.scope===scope)return;setGestureNotice('');pendingScopeFit.current=true;pendingInterpretation.current=activeInterpretation?.source==='rule-based'?activeInterpretation.id:null;const updated={...inferredRef,scope,membership:membershipFor(inferredRef,nodes)};setDraftRef(updated);setAdjustOpen(true);setSelectionState('disambiguating');setActiveInterpretation(null);setHoveredInterpretation(null);onResearchEvent('scope_changed');};
  const candidateInterpretation=(candidate:typeof ai.candidates[number]):Interpretation=>{
    const exemplars=candidate.elementIds.filter(id=>inferredRef?.exemplarIds.includes(id));
    if(candidate.id.startsWith('intent-'))return {
      id:candidate.id,label:candidate.label,description:candidate.reason,reasoning:candidate.reason,
      selectedIds:candidate.elementIds,exemplarIds:exemplars,inferredIds:candidate.elementIds.filter(id=>!exemplars.includes(id)),
      scope:inferredRef?.scope||'exemplars',confidence:'medium',source:candidate.source,level:candidate.level
    };
    return {id:candidate.id,label:`${mergeGestureIds(candidate.elementIds).length} · ${selectionOptionLabel(candidate,nodes)}`,description:candidate.reason,reasoning:candidate.reason,selectedIds:mergeGestureIds(candidate.elementIds),exemplarIds:exemplars,inferredIds:candidate.elementIds.filter(id=>!exemplars.includes(id)),scope:inferredRef?.scope||'exemplars',confidence:'medium',source:candidate.source,level:candidate.level};
  };

  // Scope switcher: counts of similar layers per scope, and the area each scope covers.
  const scopeSource=draftRef||inferredRef;
  const scopeIds=scopeSource?activeExampleIds(membershipFor(scopeSource,nodes),nodes):[];
  const scopeIdsKey=scopeIds.join('|');
  const currentScope:PanelScope=(PANEL_SCOPES as readonly ScopeLevel[]).includes(inferredRef?.scope as ScopeLevel)?inferredRef!.scope as PanelScope:inferredRef?.scope==='flow'?'document':'exemplars';
  const scopeOutline=React.useMemo(()=>{
    if(!hoveredScope||!scopeIds.length)return [];
    if(hoveredScope==='exemplars'){const box=getBoundingBox(scopeIds,nodes);return box?[{id:'drawn',x:box.x-8,y:box.y-8,w:box.w+16,h:box.h+16}]:[];}
    return scopeScreens(scopeIds,nodes,hoveredScope).map(frame=>({id:frame.id,x:frame.x,y:frame.y,w:frame.w,h:frame.h}));
  },[hoveredScope,scopeIdsKey,nodes]);
  const scopePreviewIds=React.useMemo(()=>{
    if(!hoveredScope||!scopeIds.length)return [];
    const examples=referenceRoots(scopeIds,nodes);
    if(hoveredScope==='exemplars')return examples.map(node=>node.id);
    const signatures=new Set(examples.map(node=>`${node.type}|${node.role??''}|${node.component??''}`));
    return referenceRoots(scopeElements(scopeIds,nodes,hoveredScope).filter(node=>signatures.has(`${node.type}|${node.role??''}|${node.component??''}`)).map(node=>node.id),nodes).map(node=>node.id);
  },[hoveredScope,scopeIdsKey,nodes]);
  // Hold the panel still while its hover preview moves the canvas beneath it.
  const hoverCameraOrigin=useRef<typeof transform|null>(null),hoverAnimation=useRef(0);
  const latestCamera=useRef(transform);latestCamera.current=transform;
  const focusBox=hoveredScope&&scopePreviewIds.length?getBoundingBox(scopePreviewIds,nodes):hoveredScope&&scopeOutline.length?{
    x:Math.min(...scopeOutline.map(n=>n.x)),y:Math.min(...scopeOutline.map(n=>n.y)),
    w:Math.max(...scopeOutline.map(n=>n.x+n.w))-Math.min(...scopeOutline.map(n=>n.x)),
    h:Math.max(...scopeOutline.map(n=>n.y+n.h))-Math.min(...scopeOutline.map(n=>n.y)),
  }:hoveredInterpretation&&membership?getBoundingBox(resolveInterpretationMembership(membership,hoveredInterpretation.selectedIds,hoveredInterpretation,nodes).selectedIds,nodes):null;
  const focusBoxKey=JSON.stringify(adjustOpen?focusBox:null);
  useEffect(()=>{
    cancelAnimationFrame(hoverAnimation.current);
    const box=adjustOpen?focusBox:null;
    if(!box&&!hoverCameraOrigin.current)return;
    const from=latestCamera.current;
    let target=hoverCameraOrigin.current;
    if(box){
      if(!hoverCameraOrigin.current)hoverCameraOrigin.current=from;
      // Fit into the space beside the stationary panel, keeping the target unobscured.
      const left=actionSurface?.offsetLeft||0,right=left+(actionSurface?.offsetWidth||0);
      const leftSpace=Math.max(0,left-16),rightSpace=Math.max(0,viewport.width-right-16);
      const useLeft=leftSpace>=rightSpace,available=Math.max(leftSpace,rightSpace);
      const width=available>=160?available:viewport.width;
      target=fitBounds(box,width,viewport.height);
      if(available>=160&&!useLeft)target.x+=right+16;
    }
    if(!target)return;
    const to=target,start=performance.now(),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animate=(now:number)=>{
      const t=reduced?1:Math.min(1,(now-start)/360),ease=1-Math.pow(1-t,3);
      if(t===1&&!box)hoverCameraOrigin.current=null;
      setTransform({x:from.x+(to.x-from.x)*ease,y:from.y+(to.y-from.y)*ease,scale:from.scale+(to.scale-from.scale)*ease});
      if(t<1)hoverAnimation.current=requestAnimationFrame(animate);
    };
    hoverAnimation.current=requestAnimationFrame(animate);
    return()=>cancelAnimationFrame(hoverAnimation.current);
  },[focusBoxKey,adjustOpen]);
  useEffect(()=>()=>cancelAnimationFrame(hoverAnimation.current),[]);
  // Scope and evidence changes use local candidates; only Send invokes AI.
  useEffect(()=>{
    const chosen=pendingInterpretation.current;pendingInterpretation.current=null;
    const next=chosen?ai.candidates.find(c=>c.id===chosen)||ai.candidates[0]:!activeInterpretation?ai.candidates[0]:undefined;
    if(draftRef&&next){
      const interpretation=candidateInterpretation(next);setActiveInterpretation(interpretation);
      if(pendingScopeFit.current&&membership){const ids=resolveInterpretationMembership(membership,interpretation.selectedIds,interpretation,nodes).selectedIds,box=getBoundingBox(ids,nodes);if(box)setTransform(fitBounds(box,viewport.width,viewport.height));}
    }
    if(draftRef&&!next&&!activeInterpretation&&!ai.candidates.length)setActiveInterpretation({id:'local-empty',label:'Selected layers',description:'',reasoning:'',source:'rule-based',scope:draftRef.scope,selectedIds:[],exemplarIds:[],inferredIds:[],confidence:'medium'});
    pendingScopeFit.current=false;
  },[ai.key,!!draftRef,activeInterpretation?.id]);
  useEffect(()=>{if(!adjustOpen)setHoveredScope(null);},[adjustOpen]);

  // Generate SVG path for the ink trail
  const pathD = (selectionState === 'drawing' || selectionState === 'interpreting' || selectionState === 'disambiguating') && currentPath.length > 1
    ? `M ${currentPath.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ')}`
    : '';

  // Active highlights
  const activeCandidate = hoveredInterpretation || activeInterpretation;
  const currentInterpretation=activeInterpretation||confirmedRef?.activeInterpretation;
  const currentMembership=membership?resolveInterpretationMembership(membership,activeInterpretation?.selectedIds||confirmedRef?.activeInterpretation?.selectedIds||confirmedRef?.selectedIds||[],currentInterpretation,nodes):null;
  const displayedMembership=membership&&activeCandidate?resolveInterpretationMembership(membership,activeCandidate.selectedIds,activeCandidate,nodes):null;
  const scopeMembership=membership&&hoveredScope?resolveMembership(membership,scopePreviewIds,nodes):null;
  const showObjectHighlights=!(draftRef&&inkReading);
  const activeIds = !showObjectHighlights?[]:scopeMembership?scopeMembership.selectedIds:displayedMembership?displayedMembership.selectedIds:(draftRef?[]:confirmedRef?.membership?validReferenceIds(confirmedRef,nodes):confirmedRef?.selectedIds||[]);
  const membershipOutlines=showObjectHighlights&&!!membership&&(!!draftRef||!!confirmedRef?.membership)&&!movingIds.length;
  const outlineMembership=scopeMembership||displayedMembership||(membership?resolveMembership(draftRef?membership:{...membership,includedIds:[]},draftRef?[]:confirmedRef?.selectedIds||[],nodes):null);
  const drawingStack = selectionState==='drawing' && !!pendingPointer.current?.shift;
  const showGestureAnimation = selectionState==='drawing' || !!draftRef&&inkReading;
  const previewing = !!activeCandidate && !drawingStack;
  const reading=!!draftRef&&inkReading;
  // Network status only appears for explicitly requested AI exploration.
  // Beat 3: once suggestions arrive the ink settles into solid outlines on the touched layers.
  const settled=!!draftRef&&!ai.loading&&ai.candidates.length>0&&!drawingStack;
  const readingPaths=reading?referenceInkPaths(gesturePaths,gestureEvidence.current,evidenceIds,nodes):gesturePaths;
  const showInk=showGestureAnimation&&readingPaths.length>0;
  const touchedPhase:TouchedPhase=selectionState==='drawing'?'caught':reading?'reading':settled?'settled':'caught';
  // Outline only the top-level touched layers, so a card reads as one object rather than every child.
  const touchedRoots=draftRef?readingOrder(referenceRoots(draftRef.exemplarIds,nodes).map(n=>n.id),nodes):[];
  const touchedIds=!showObjectHighlights?[]:selectionState==='drawing'?caughtIds:!membershipOutlines&&draftRef&&!previewing?touchedRoots:[];
  const styleHoverIds=Array.isArray(hoveredSourceId)?hoveredSourceId:hoveredSourceId?[hoveredSourceId]:[];
  const styleHighlights=referenceRoots([...new Set([...styleHoverIds,...(sourceId?[sourceId]:[]),...(pickingSource&&pickHoverId?[pickHoverId]:[])])],nodes);
  const pinnedIntent=activeInterpretation?.id.startsWith('intent-')?activeInterpretation:undefined;
  const visibleCandidates=pinnedIntent&&!ai.candidates.some(candidate=>candidate.id===pinnedIntent.id)
    ?[{id:pinnedIntent.id,label:pinnedIntent.label,reason:pinnedIntent.reasoning,elementIds:pinnedIntent.selectedIds,
      evidenceIds:pinnedIntent.exemplarIds,source:pinnedIntent.source||'rule-based' as const,level:'semantic' as const},...ai.candidates]
    :ai.candidates;
  const spotlightNodes=previewSpotlightNodes(hoveredInterpretation?displayedMembership?.selectedIds||[]:previewSpotlightIds,nodes);
  const submitMeaning=async(event:React.FormEvent)=>{
    event.preventDefault();const intent=chatInput.trim();if(!intent||ai.loading)return;
    const request=++chatRequest.current,key=ai.key;
    setReferenceChat(previous=>[...previous,{role:'user',text:intent}]);setChatInput('');setHoveredInterpretation(null);setInkReading(true);
    onResearchEvent('ai_interpretation_requested');
    const result=await ai.request(intent,currentMembership?.selectedIds||[],activeInterpretation?.id);
    if(request!==chatRequest.current)return;
    if(result?.candidate){setActiveInterpretation(candidateInterpretation(result.candidate));setInkReading(false);}
    else if(result)setInkReading(false);
    const text=result?result.message:chatContext.current!==key?'The reference changed. Send again to refine this selection.':undefined;
    if(text)setReferenceChat(previous=>[...previous,{role:'assistant',text}]);
  };
  const stopRefinement=()=>{chatRequest.current++;ai.cancel();setInkReading(false);setReferenceChat(previous=>[...previous,{role:'assistant',text:'Stopped. Local interpretations are still available.'}]);};

  const exemplarIds = activeCandidate ? activeCandidate.exemplarIds : (inferredRef?.exemplarIds || []);
  // Beat 4: a hovered suggestion's outlines spread outward from the drawn layers.
  const popping=previewing&&!membershipOutlines&&!reducedMotion;
  const spread=popping&&activeCandidate?spreadDelays(activeIds,activeCandidate.exemplarIds,nodes):{};
  // Suggestion previews draw their outlines as hand-drawn lines that boil like the gesture ink.
  const previewFrame=useBoil(previewing&&!membershipOutlines&&!movingIds.length,isPanning,reducedMotion);

  const boundingBox = activeIds.length > 0 ? getBoundingBox(activeIds, nodes) : null;
  // Candidate hover affects canvas highlighting, never the popup's selection anchor.
  const actionBounds=getBoundingBox(draftRef?draftRef.exemplarIds:confirmedRef?.selectedIds||[],nodes);
  const actionBoundsKey=JSON.stringify(actionBounds);
  // A gesture draft keeps one toolbar while its interpretation is adjusted; confirmed selections get one each.
  // Opening or collapsing Adjust interpretation swaps the toolbar for the panel (and back) with the same bounce.
  // A scope switch on a clicked selection makes a draft of the same layers; keep that toolbar instead of bouncing a new one.
  const toolbarKey=draftRef?'reference-draft':`selection:${(confirmedRef?.selectedIds||[]).join('|')}:${adjustOpen?'panel':'bar'}`;
  useDraggablePanel(actionSurface,JSON.stringify(confirmedRef?.selectedIds||draftRef?.exemplarIds||[]),adjustOpen);
  useLayoutEffect(()=>{
    if(!actionSurface)return;
    const place=()=>{
      if(hoverCameraOrigin.current)return;
      const placed=selectionActionLayout(actionBounds,transform,viewport,{width:actionSurface.offsetWidth,height:actionSurface.offsetHeight});
      setActionPosition(previous=>previous.left===placed.left&&previous.top===placed.top?previous:placed);
    };
    place();const observer=new ResizeObserver(place);observer.observe(actionSurface);
    return()=>observer.disconnect();
  },[actionSurface,actionBoundsKey,transform.x,transform.y,transform.scale,viewport.width,viewport.height,adjustOpen]);
  useEffect(()=>{setAdjustOpen(false);setHoveredInterpretation(null);},[confirmedRef?.selectedIds.join('|'),sharing]);
  const gestureBB = currentPath.length > 0 ? {
    x: Math.min(...currentPath.map(p => p.x)),
    y: Math.min(...currentPath.map(p => p.y)),
    w: Math.max(...currentPath.map(p => p.x)) - Math.min(...currentPath.map(p => p.x)),
    h: Math.max(...currentPath.map(p => p.y)) - Math.min(...currentPath.map(p => p.y))
  } : null;

  // Frame children share the screen's rounded clipping boundary, while world coordinates stay unchanged.
  const renderNode = (node: UIElement, frame?: UIElement): React.ReactNode => {
            const isScreen = node.type === 'screen';
            const isSelected = (movingIds.length?movingIds:activeIds).includes(node.id);
            const isExemplar = exemplarIds.includes(node.id);
            const membershipTarget=membership?membershipCanvasTarget(node.id,membership,activeInterpretation?.selectedIds||confirmedRef?.activeInterpretation?.selectedIds||confirmedRef?.selectedIds||[],nodes)?.id:undefined;
            const membershipAction=membershipTarget&&(draftRef&&activeInterpretation||!draftRef&&confirmedRef?.membership)&&!isScreen&&!node.library?(currentMembership?.selectedIds.includes(membershipTarget)?'Click to remove':'Click to add'):undefined;
            const isHovered = hoveredNodeId === node.id && toolMode === 'pointer';

            return (
              <div
                key={node.id}
                data-canvas-node={node.id}
                aria-description={membershipAction}
                tabIndex={!isScreen&&membership&&(currentMembership?.selectedIds.includes(node.id)||membership.excludedIds.includes(node.id))?0:undefined}
                onKeyDown={event=>{if(event.target!==event.currentTarget||!membership)return;if(event.key==='Enter'||event.key==='Delete'||event.key==='Backspace'){event.preventDefault();event.stopPropagation();toggleMember(node.id,!currentMembership?.selectedIds.includes(node.id));}}}
                role={node.role==='productImage'||isMockSymbol(node)?'img':undefined}
                aria-label={node.role==='productImage'||isMockSymbol(node)?node.label:undefined}
                onPointerDown={event=>{if(isScreen&&toolMode==='pointer'&&!draftRef&&!isSpacePressed&&event.button===0&&!pickingSource){event.stopPropagation();commitClick(node,event.shiftKey,confirmedRef);}else handleNodePointerDown(event,isScreen&&toolMode==='reference'?null:node);}}
                onMouseEnter={() => !isScreen && setHoveredNodeId(toolMode==='pointer'?canvasSelectionTarget(node.id,nodes,confirmedRef?.selectedIds||[])?.id||node.id:node.id)}
                onMouseLeave={() => !isScreen && setHoveredNodeId(null)}
                className={`absolute transition-opacity duration-150 ${
                  isScreen
                    ? 'overflow-hidden pointer-events-auto'
                    : `pointer-events-auto flex ${node.textVerticalAlign==='top'?'items-start':node.textVerticalAlign==='bottom'?'items-end':'items-center'} ${node.textAlign==='left'?'justify-start text-left':node.textAlign==='right'?'justify-end text-right':'justify-center text-center'} overflow-hidden ${draftRef&&activeInterpretation?'membership-hit-target':'cursor-pointer'}`
                } ${showObjectHighlights && isHovered && !isSelected ? 'ring-1 ring-[#0d99ff] ring-offset-1 ring-offset-transparent' : ''}`}
                style={{
                  left: node.x - (frame?.x || 0),
                  top: node.y - (frame?.y || 0),
                  width: node.w,
                  height: node.h,
                  backgroundColor: node.bg || 'transparent',
                  color: node.color || '#18181b',
                  borderRadius: node.role==='favorite'?'50%':node.radius||0,
                  border: isScreen ? 'none' : node.border || 'none',
                  fontSize: mockFontSize(node),
                  fontWeight: node.fontWeight as any,
                  textAlign:node.textAlign,fontFamily:node.fontFamily,paddingInline:mockContentPadding(node),lineHeight:node.lineHeight||1.2,letterSpacing:node.letterSpacing,boxShadow:isScreen?'0 1px 4px #00000008':node.shadow,
                  cursor:isPanning?'grabbing':isSpacePressed||toolMode==='pan'?'grab':selectionState==='drawing'?'crosshair':membershipCursor(membershipAction,!pickingSource&&!shareMode&&!!(draftRef&&activeInterpretation||toolMode==='reference'&&confirmedRef?.membership)),
                  opacity: 1
                }}
              >
                {isScreen && <div className="absolute inset-0 pointer-events-none z-20" style={{ border: node.border, borderRadius: node.radius }} />}
                {/* Screen Mock Status Bar */}
                {isScreen && !node.library && (
                  <div className="absolute top-0 inset-x-0 h-11 px-6 flex items-center justify-between text-zinc-800 text-xs font-semibold select-none pointer-events-none z-10">
                    <span>9:41</span>
                    <div className="w-20 h-4.5 bg-black rounded-full mx-auto" />
                    <div className="flex items-center gap-1.5 text-[10px]">
                      <span>5G</span>
                      <div className="w-5 h-2.5 rounded-sm border border-zinc-200 p-0.5 flex items-center">
                        <div className="w-full h-full bg-zinc-800 rounded-2xs" />
                      </div>
                    </div>
                  </div>
                )}


                {isScreen && nodes.filter(child => child.type !== 'screen' && child.screen === node.screen).map(child => renderNode(child, node))}

                {/* Text / Label */}
                {!isScreen&&isMockSymbol(node)&&<MockSymbol node={node}/>}
                {!isScreen&&node.role==='productImage'&&<ProductIllustration label={node.label}/>}
                {node.id==='home-hero'&&<div className="absolute right-1 bottom-0 w-28 h-24 pointer-events-none"><ProductIllustration label="Lounge chair"/></div>}
                {!isScreen&&!isMockSymbol(node)&&node.role!=='productImage' && (
                  <span title={node.text} style={{maxWidth:node.id==='home-hero'?'68%':undefined,lineHeight:wrapsMockText(node)?(node.lineHeight||1.35):undefined}} className={`${wrapsMockText(node)?'whitespace-pre-line':'truncate'} pointer-events-none select-none ${node.role === 'price' || node.role === 'originalPrice' ? 'tabular-nums' : ''}`}>
                    {node.text || ''}
                  </span>
                )}
              </div>
            );

  };

  return (
    <div
      onMouseOver={event=>{
        const target=event.target as HTMLElement,raw=target.closest?.('[data-canvas-node]')?.getAttribute('data-canvas-node');
        if(pickingSource){const next=raw?pickSourceTarget(raw,nodes,{selected:confirmedRef?.selectedIds||[]})?.id||null:null;setPickHoverId(previous=>previous===next?previous:next);}
      }}
      onMouseLeave={()=>setPickHoverId(null)}
      className={`relative w-full h-full overflow-clip bg-[#f5f5f5] select-none
        ${isPanning || isSpacePressed ? 'cursor-grab' : selectionState === 'drawing' ? 'cursor-crosshair' : toolMode === 'pan' ? 'cursor-grab' : 'cursor-default'}`}
    >
      <CanvasFrameLabels frames={nodes.filter(node=>node.type==='screen')} camera={transform} selectedIds={activeIds} disabled={pickingSource} onSelect={(frame,shift)=>commitClick(frame,shift,confirmedRef)} onPointerDown={(event,frame)=>{event.stopPropagation();if(toolMode==='pointer'&&!isSpacePressed&&event.button===0){event.preventDefault();commitClick(frame,event.shiftKey,confirmedRef);}else handlePointerDown(event,null);}}/>
      {gestureNotice&&<div className="gesture-notice" role="status">{gestureNotice}<button type="button" aria-label="Dismiss gesture message" onClick={()=>setGestureNotice('')}><X size={14}/></button></div>}
      <ReferencePins references={sharedReferences} nodes={nodes} camera={transform} viewport={viewport} activeId={activeSharedId} dismissChooser={sharing} onChooserChange={setPinChooserOpen} onOpen={onOpenShared}/>
      {/* One AI review surface; editing is available only after reference confirmation. */}
      {/* The selection toolbar springs in with a small overshoot and pops out (scale up, then shrink). */}
      <AnimatePresence>{!shareMode&&!sharing&&!inspectorOpen&&inferredRef?.selectedIds.every(id=>nodes.find(node=>node.id===id)?.type!=='screen')&&(selectionState==='preview'||!!draftRef)&&inferredRef&&<motion.div key={toolbarKey} ref={surfaceRef(toolbarKey)} initial={reducedMotion?false:{opacity:0,scale:.86,y:6}} animate={{opacity:1,scale:1,y:0,transition:{type:'spring',stiffness:520,damping:17,mass:.8,opacity:{duration:.12,ease:'easeOut'}}}} exit={reducedMotion?{opacity:0,transition:{duration:0}}:{opacity:[1,1,0],scale:[1,1.05,.82],y:[0,-2,6],transition:{duration:.22,times:[0,.35,1],ease:'easeIn'}}} className={`selection-context action-context horizontal-reference-context absolute z-40 flex flex-col items-stretch pointer-events-none ${adjustOpen?'is-expanded':''} ${viewport.width<380?'is-compact':''} ${inferredRef.selectionMethod==='conventional'?'conventional':''}`} role="region" aria-label="Selection actions" onPointerDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()} style={{left:actionPosition.left,top:actionPosition.top,width:adjustOpen?Math.min(INTERPRETATION_PANEL_WIDTH,viewport.width-16):'max-content',maxWidth:Math.max(0,viewport.width-16),maxHeight:Math.max(0,viewport.height-16),'--adjustment-space':`${Math.max(0,viewport.height-16-44)}px`} as React.CSSProperties}>
        {adjustOpen&&draftRef&&membership?<ReferenceInterpretationPanel
          choices={visibleCandidates.length?visibleCandidates.map(c=>({id:c.id,label:c.id.startsWith('intent-')?`AI refinement · ${c.label}`:selectionOptionLabel(c,nodes),count:resolveInterpretationMembership(membership,c.id.startsWith('intent-')?c.elementIds:mergeGestureIds(c.elementIds),c.id.startsWith('intent-')?{id:c.id} as Interpretation:undefined,nodes).selectedIds.length})):(currentMembership?.selectedIds.length?[{id:'membership-manual',label:'Selected objects',count:currentMembership.selectedIds.length}]:[])}
          interpretationId={activeInterpretation?.id||''} scope={currentScope}
          onInterpretation={id=>{if(id==='membership-manual'&&activeInterpretation){commitInterpretation(activeInterpretation);return;}const candidate=visibleCandidates.find(c=>c.id===id);if(candidate){onResearchEvent('candidate_activated');commitInterpretation(candidateInterpretation(candidate));}}}
          onPreview={id=>{const candidate=id?visibleCandidates.find(c=>c.id===id):undefined;setHoveredInterpretation(candidate?candidateInterpretation(candidate):null);}}
          onEngage={()=>setInkReading(false)} onScope={handleScopeChange} onScopePreview={scope=>setHoveredScope(scope as PanelScope|null)} onDismiss={cancelMembership}
          input={chatInput} onInput={setChatInput} onSubmit={submitMeaning} loading={ai.loading} messages={referenceChat} onStop={stopRefinement}
        />:<><ReferenceActions selectionPending={!!draftRef} compareOwn={compareOwn} compareReady={compareReady&&inferredRef.selectedIds.length>=2} compareHint={compareHint} shareLabel={shareLabel} onCompare={onCompare} onAction={intent=>{setAdjustOpen(false);onAcceptReference(intent);}} expanded={false} onMore={()=>{refocusToggle.current=true;setAdjustOpen(true);setHoveredInterpretation(null);if(confirmedRef&&!draftRef){setSelectionState('disambiguating');setDraftRef({...confirmedRef,membership:membershipFor(confirmedRef,nodes)});setActiveInterpretation(confirmedRef.activeInterpretation||null);}}}/></>}

      </motion.div>}</AnimatePresence>

      <div
        ref={containerRef}
        className="absolute inset-0 origin-top-left touch-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onLostPointerCapture={()=>{if(pendingPointer.current||panPoint.current)handlePointerCancel();}}
      >
        <div
          style={{
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
            transformOrigin: '0 0'
          }}
          className="w-full h-full relative"
        >
          {/* Canvas Dot Grid Background */}
          <div
            className="absolute inset-0 pointer-events-none opacity-20"
            style={{
              width: 5000,
              height: 3000,
              backgroundImage: 'radial-gradient(#a1a1aa 1.5px, transparent 1.5px)',
              backgroundSize: '32px 32px'
            }}
          />

          {/* Render All UI Nodes with Real Conventional Selection Handlers */}
          {nodes.filter(node => node.type === 'screen' || !node.screen).map(node => renderNode(node))}

          {sharedReferences.filter(ref=>ref.id===activeSharedId&&!ref.archivedAt).flatMap(ref=>nodes.filter(n=>ref.elementIds.includes(n.id)).map(node=><div key={`shared-${ref.id}-${node.id}`} className={`shared-target absolute pointer-events-none z-20 ${ref.sourceUser==='A'?'shared-a':'shared-b'}`} style={{left:node.x-2,top:node.y-2,width:node.w+4,height:node.h+4,borderRadius:(node.radius||0)+2,borderWidth:2/transform.scale}}/>))}

          {styleHighlights.map(node=>{
            const inset=2/transform.scale,width=node.w+2*inset,height=node.h+2*inset;
            const corner=Math.min(12/transform.scale,width/3,height/3);
            const corners=`M0 ${corner}V0H${corner} M${width-corner} 0H${width}V${corner} M${width} ${height-corner}V${height}H${width-corner} M${corner} ${height}H0V${height-corner}`;
            return <div key={node.id} className="style-preview-marker absolute pointer-events-none z-30" aria-hidden="true"
              style={{left:node.x-inset,top:node.y-inset,width,height}}>
              <svg width={width} height={height} fill="none">
                <path d={corners} className="style-preview-halo" vectorEffect="non-scaling-stroke"/>
                <path d={corners} className="style-preview-corners" vectorEffect="non-scaling-stroke"/>
              </svg>
              {!Array.isArray(hoveredSourceId)&&(node.id===sourceId||node.id===hoveredSourceId)&&<span>Style source</span>}
            </div>;
          })}
          {spotlightNodes.length>0&&<svg data-canvas-spotlight={hoveredInterpretation?"interpretation":"comparison"} className="absolute inset-0 pointer-events-none overflow-visible z-20" style={{width:5000,height:3000}} aria-hidden="true">
            <defs><mask id="selection-preview-focus" maskUnits="userSpaceOnUse" x={-transform.x/transform.scale} y={-transform.y/transform.scale} width={viewport.width/transform.scale} height={viewport.height/transform.scale}>
              <rect x={-transform.x/transform.scale} y={-transform.y/transform.scale} width={viewport.width/transform.scale} height={viewport.height/transform.scale} fill="white"/>
              {spotlightNodes.map(n=><rect data-spotlight-node={n.id} key={n.id} x={n.x-2} y={n.y-2} width={n.w+4} height={n.h+4} rx={(n.radius||0)+2} fill="black"/>)}
            </mask></defs>
            <rect x={-transform.x/transform.scale} y={-transform.y/transform.scale} width={viewport.width/transform.scale} height={viewport.height/transform.scale} fill="#101d27" fillOpacity="0.55" mask="url(#selection-preview-focus)"/>
          </svg>}
          {nodes.filter(node=>node.type==='screen'&&activeIds.includes(node.id)).map(frame=><div key={`frame-outline-${frame.id}`} className="canvas-frame-outline" style={{left:frame.x,top:frame.y,width:frame.w,height:frame.h,borderWidth:1/transform.scale}}/>)}
          {scopeOutline.map(area=><div key={`scope-outline-${area.id}`} className="canvas-scope-outline" style={{left:area.x,top:area.y,width:area.w,height:area.h,borderWidth:2/transform.scale,borderRadius:8/transform.scale}}/>)}
          {membershipOutlines&&outlineMembership&&<ReferenceMembershipOutlines {...outlineMembership} excludedIds={[...outlineMembership.excludedIds,...outlineMembership.blockedIds]} nodes={nodes} scale={transform.scale} focusedId={focusedMemberId} sketch={!!draftRef} paused={isPanning} reducedMotion={reducedMotion}/>}
          {/* Individual Selection Ring Overlays */}
          <AnimatePresence>
            {!membershipOutlines && !showGestureAnimation && ((selectionState === 'rect-selecting' && pendingPointer.current?.shift) || selectionState === 'moving' || selectionState === 'preview' || selectionState === 'disambiguating') && (movingIds.length||activeIds.length) > 0 && nodes.filter(n => (movingIds.length?movingIds:activeIds).includes(n.id) && n.type !== 'screen').map(node => {
              const isExemplar = exemplarIds.includes(node.id);
              const isConventional = inferredRef?.selectionMethod === 'conventional';
              const sketched = previewing && !movingIds.length;
              const outline = sketched ? rectOutlinePoints(1, 1, node.w + 2, node.h + 2) : [];

              return (
                <motion.div
                  key={`highlight-${node.id}-${previewing?activeCandidate?.id:''}`}
                  initial={popping ? { opacity: 0, scale: 0.92 } : { opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={popping ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.98 }}
                  transition={popping ? { duration: 0.22, ease: [0.2, 0.8, 0.2, 1.2], delay: (spread[node.id] || 0) / 1000 } : { duration: 0.1 }}
                  className={`absolute pointer-events-none z-20 ${
                    sketched
                      ? 'overflow-visible'
                      : isConventional
                      ? 'border-2 border-[#0d99ff] bg-[#0d99ff]/15 shadow-sm'
                      : isExemplar
                      ? 'border-2 border-[#0d99ff] bg-transparent shadow-sm'
                      : 'border-2 border-[#0d99ff] bg-transparent shadow-sm'
                  }`}
                  style={{
                    left: node.x - 2,
                    top: node.y - 2,
                    width: node.w + 4,
                    height: node.h + 4,
                    borderRadius: (node.radius || 0) + 3
                  }}
                >
                  {sketched && <svg className="absolute inset-0 overflow-visible" width={node.w + 4} height={node.h + 4} aria-hidden="true">
                    <path data-preview-outline={node.id} d={inkPathD(previewFrame >= 0 ? jitterCopies(outline, idSeed(node.id), 1.5 / transform.scale)[previewFrame] : outline, true)} fill="none" stroke="#0d99ff" strokeWidth={2} strokeLinejoin="round"/>
                  </svg>}
                </motion.div>
              );
            })}
          </AnimatePresence>


          {/* FIGMA-STYLE OVERALL BOUNDING BOX WITH CLEAN CORNER HANDLES ONLY (NO CLUTTERED FLOATING BADGES) */}
          <AnimatePresence>
            {!membershipOutlines && !draftRef && activeIds.length > 1 && (selectionState === 'preview' || selectionState === 'disambiguating' || (selectionState === 'rect-selecting' && pendingPointer.current?.shift)) && boundingBox && !activeIds.every(id=>nodes.find(node=>node.id===id)?.type==='screen') && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute pointer-events-none z-20"
                style={{
                  left: boundingBox.x - 4,
                  top: boundingBox.y - 4,
                  width: boundingBox.w + 8,
                  height: boundingBox.h + 8
                }}
              >
                {/* Clean Blue Bounding Box Outline */}
                <div className="w-full h-full border border-[#0d99ff]/70 relative">
                  {/* Selection boundary only; no editing handles. */}

                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Drawing Ink Trail / Marquee Overlay */}
          <svg
            className="absolute inset-0 pointer-events-none overflow-visible z-40"
            style={{ width: 5000, height: 3000 }}
          >
            <AnimatePresence>
              {showInk&&<motion.g key="gesture-ink" initial={{opacity:1,scale:1}} exit={reducedMotion?{opacity:0,transition:{duration:0}}:{opacity:0,scale:.96,transition:{duration:.35,ease:'easeIn'}}} style={{transformBox:'fill-box',transformOrigin:'center'}}>
                <GestureInk paths={readingPaths} scale={transform.scale} reading={reading} fillRegion paused={isPanning} reducedMotion={reducedMotion}/>
              </motion.g>}
            </AnimatePresence>
            {touchedIds.length>0&&<TouchedOutlines ids={touchedIds} nodes={nodes} scale={transform.scale} phase={touchedPhase} paused={isPanning} reducedMotion={reducedMotion}/>}
            <AnimatePresence>
              {pathD && (
                <motion.path
                  initial={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.3 } }}
                  d={pathD}
                  fill="none"
                  stroke="#0d99ff"
                  strokeWidth={2 / transform.scale}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Conventional Marquee Box */}
              {selectionState === 'rect-selecting' && rectStart && currentPath.length === 2 && (
                <rect
                  x={Math.min(rectStart.x, currentPath[1].x)}
                  y={Math.min(rectStart.y, currentPath[1].y)}
                  width={Math.abs(currentPath[1].x - rectStart.x)}
                  height={Math.abs(currentPath[1].y - rectStart.y)}
                  fill="rgba(13, 153, 255, 0.12)"
                  stroke="#0d99ff"
                  strokeWidth="1.5"
                  strokeDasharray="4 2"
                />
              )}
            </AnimatePresence>
          </svg>

          {/* Brief "Interpreting..." Status Banner (During 300ms inference) */}
          <AnimatePresence>
            {selectionState === 'interpreting' && gestureBB && (
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="absolute bg-white border border-[#0d99ff]/40 text-zinc-900 px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-lg flex items-center gap-2 pointer-events-none z-50 ring-4 ring-[#0d99ff]/20"
                style={{
                  left: gestureBB.x + gestureBB.w / 2,
                  top: gestureBB.y - 36,
                  transform: 'translateX(-50%)'
                }}
              >
                <div className="w-3 h-3 border-2 border-[#0d99ff] border-t-white rounded-full animate-spin" />
                <span>Understanding your selection…</span>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>

    </div>
  );
}
