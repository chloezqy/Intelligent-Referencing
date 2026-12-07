export type NodeType = 
  | 'screen' 
  | 'card' 
  | 'button' 
  | 'text' 
  | 'image' 
  | 'header' 
  | 'icon' 
  | 'badge' 
  | 'group' 
  | 'rect' 
  | 'tabbar' 
  | 'chip' 
  | 'input' 
  | 'stepper';

export interface UIElement {
  id: string;
  type: NodeType;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  parent?: string;
  text?: string;
  subtext?: string;
  badge?: string;
  iconName?: string;
  
  // Semantic metadata for intelligent inference
  role?: 'price' | 'originalPrice' | 'primaryCTA' | 'secondaryCTA' | 'rating' | 'favorite' | 'productTitle' | 'filterChip' | 'stepper' | 'productImage' | 'navTitle' | 'card' | 'badge' | 'searchBar' | 'tabIcon' | 'errorBanner';
  component?: 'ProductCard' | 'CartItem' | 'NavBar' | 'TabBar' | 'FilterBar' | 'DetailHero' | 'CheckoutCard' | 'ReviewCard' | 'AddressCard' | 'PaymentCard';
  screen?: 'Home' | 'Search' | 'Detail' | 'Favorites' | 'Cart' | 'Checkout' | 'Design System';
  group?: string;

  // Visual styling
  bg?: string;
  color?: string;
  fontSize?: number;
  radius?: number;
  border?: string;
  fontWeight?: string;
  fontFamily?: string;
  textAlign?: 'left'|'center'|'right';
  textVerticalAlign?: 'top'|'middle'|'bottom';
  lineHeight?: number;
  letterSpacing?: number;
  shadow?: string;
  spacing?: number;
  library?: boolean;
  selected?: boolean;
  token?: string;
  originalBg?: string;
  originalText?: string;
}

export interface Point {
  x: number;
  y: number;
}

export type ToolMode = 'pointer' | 'reference' | 'pan';

export type SelectionState = 'idle' | 'moving' | 'drawing' | 'interpreting' | 'disambiguating' | 'preview' | 'rect-selecting';

export type ScopeLevel = 'exemplars' | 'screen' | 'flow' | 'document';

export interface Interpretation {
  source?: 'rule-based'|'model';
  level?: 'geometric'|'structural'|'semantic';
  id: string;
  label: string;
  description: string;
  selectedIds: string[];
  exemplarIds: string[];
  inferredIds: string[];
  confidence: 'high' | 'medium' | 'low';
  scope: ScopeLevel;
  
  matchingRole?: string;
  matchingComponent?: string;
  targetScreen?: string;
  reasoning: string;
}

export interface InferredReference {
  /** Gesture provenance and explicit user edits, retained independently of candidates. */
  membership?: ReferenceMembership;
  selectedIds: string[];
  exemplarIds: string[];
  label: string;
  activeInterpretation?: Interpretation;
  matchingRole?: string;
  matchingComponent?: string;
  scope: ScopeLevel;
  selectionMethod?: 'smart-ref' | 'conventional';
  clicksCount?: number;
}

export interface ReferenceMembership {
  /** Original gesture provenance. Positive examples are derived after exclusions. */
  touchedIds: string[];
  excludedIds: string[];
  includedIds: string[];
}

