import assert from 'node:assert/strict';
import { ExploreCallout } from '../site/src/ui/ExploreCallout.js';

globalThis.ResizeObserver=class {
  constructor(callback){this.callback=callback;}
  observe(){}
  disconnect(){}
};

const attributes={};
const path={setAttribute(name,value){attributes[name]=value;}};
const svg={setAttribute(name,value){attributes['svg:'+name]=value;},querySelector(){return path;}};
const label={style:{},getBoundingClientRect(){return {width:108,height:12};}};
const bounds={width:1440,height:900};
const container={
  querySelector(selector){
    if(selector==='.explore-leader')return svg;
    if(selector==='.explore-label')return label;
    return null;
  },
  getBoundingClientRect(){return bounds;}
};
const renderer={getPlanetTopAnchor(){return {x:bounds.width/2,y:280};}};
const callout=new ExploreCallout(container,renderer);

assert.equal(attributes.d,'M 720.00 280.00 L 682.95 242.95 Q 678.00 238.00 671.00 238.00 L 556.00 238.00');
assert.equal(label.style.left,'556.00px');
assert.equal(label.style.top,'217.00px');
assert.equal(attributes['svg:viewBox'],'0 0 1440 900');

// Re-layout for a narrow/tall viewport: anchor remains renderer-derived,
// and the diagonal segment stays compact rather than scaling with screen width.
bounds.width=390;
bounds.height=844;
callout.update();
assert.equal(attributes.d,'M 195.00 280.00 L 157.95 242.95 Q 153.00 238.00 146.00 238.00 L 31.00 238.00');
assert.equal(attributes['svg:viewBox'],'0 0 390 844');
assert.equal(label.style.left,'31.00px');

callout.dispose();
console.log('callout-smoke: PASS');
