import assert from 'node:assert/strict';
import { ExploreCallout } from '../site/src/ui/ExploreCallout.js';

globalThis.ResizeObserver=class {
  constructor(callback){this.callback=callback;}
  observe(){}
  disconnect(){}
};

const attributes={};
const label={style:{},classList:{add(name){attributes.className=name;}},getBoundingClientRect(){return {width:108,height:12};}};
const bounds={width:1440,height:900};
const container={
  querySelector(selector){
    if(selector==='.explore-label')return label;
    return null;
  },
  getBoundingClientRect(){return bounds;}
};
const renderer={getPlanetTopAnchor(){return {x:bounds.width/2,y:280};}};
const callout=new ExploreCallout(container,renderer);

assert.equal(label.style.left,'754.00px');
assert.equal(label.style.top,'246.00px');
assert.equal(attributes.className,'is-positioned');

// Re-layout for a narrow/tall viewport: anchor remains renderer-derived,
// and the diagonal segment stays compact rather than scaling with screen width.
bounds.width=390;
bounds.height=844;
callout.update();
assert.equal(label.style.left,'229.00px');
assert.equal(label.style.top,'246.00px');

callout.dispose();
console.log('callout-smoke: PASS');
