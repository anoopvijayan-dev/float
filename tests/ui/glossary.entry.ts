// The glossary and the panel base on their own, bundled into a blank page by glossary.e2e.ts, so
// the game itself carries no test hook (R78).
export { createGlossary, TIP_ID } from '../../src/ui/glossary.ts';
export { glossaryFor, toggleButton } from '../../src/ui/panel-base.ts';
export { GLOSSARY } from '../../src/params/glossary.ts';
export { findTerms, wholeTerm, GLOSSARY_SKIP } from '../../src/ui/glossary.ts';
