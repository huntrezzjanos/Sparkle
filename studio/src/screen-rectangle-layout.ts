/** Source rectangle fields observed in stock v171/v174 templates and public
 * v181 authoring projects. Other canvas modes and anchors remain explicit gaps. */
type Fields = Record<string, unknown>;
type Unit = {value?: unknown; unit?: {unitBase?: unknown; multiplier?: unknown}};

export type ScreenRectangleLayout = {
  canvasWidth: number;
  canvasHeight: number;
  width: number;
  height: number;
  x: number;
  y: number;
};

function compiledLength(raw:unknown, unit:unknown, extent:number):number {
  if(raw && typeof raw==='object'){
    const dim=raw as Fields;
    if(dim.modelName!=='dimen')return NaN;
    unit=dim.unit;raw=dim.value??0;
  }
  if(typeof raw!=='number'||!Number.isFinite(raw))return NaN;
  if(unit==='percent')return raw*extent/100;
  if(unit==='px'||unit==='m'||raw===0)return raw;
  return NaN;
}

export function resolveCompiledRectangle(canvas:Fields,rect:Fields):ScreenRectangleLayout {
  const canvasWidth=canvas.width,canvasHeight=canvas.height;
  if((canvas.renderMode??'screenSpace')!=='screenSpace'||typeof canvasWidth!=='number'||typeof canvasHeight!=='number'||
     ![canvasWidth,canvasHeight].every(n=>Number.isFinite(n)&&n>0))throw Error('Compiled canvas space or dimensions are unavailable.');
  if(rect.horizontalAlignment!=='center'||rect.verticalAlignment!=='center'||(rect.scalingOption??'ignore')!=='ignore'||
     [canvas,rect].some(row=>(row.renderPass??'mainScene')!=='mainScene'||(Array.isArray(row.renderPassIdentifiers)&&row.renderPassIdentifiers.length)))
    throw Error('Compiled rectangle alignment or render pass is unavailable.');
  const width=compiledLength(rect.width,rect.widthUnit,canvasWidth),height=compiledLength(rect.height,rect.heightUnit,canvasHeight);
  const x=compiledLength(rect.xOffset??0,'px',canvasWidth),y=-compiledLength(rect.yOffset??0,'px',canvasHeight);
  if(![width,height,x,y].every(Number.isFinite)||width<0||height<0)throw Error('Compiled rectangle dimensions are unavailable.');
  for(const k of ['marginBottom','marginEnd','marginStart','marginTop']){
    if(compiledLength(rect[k]??0,'px',canvasWidth)!==0)throw Error('Compiled rectangle margins are unavailable.');
  }
  return {width,height,x,y,canvasWidth,canvasHeight};
}

function length(raw: unknown, extent: number): number {
  if (!raw || typeof raw !== 'object') return NaN;
  const field = raw as Unit;
  if (field.unit?.multiplier !== 1 || typeof field.value !== 'number' || !Number.isFinite(field.value)) return NaN;
  if (field.unit.unitBase === 10) return field.value;
  if (field.unit.unitBase === 20) return extent * field.value / 100;
  return NaN;
}

function pinnedOffset(rectangle: Fields, field: string, extent: number): number {
  // The pinned profiles admitted here serialize their offsets explicitly.
  return length(rectangle[field], extent);
}

export function resolveScreenRectangleLayout(canvas: Fields, rectangle: Fields): ScreenRectangleLayout {
  if (![0, 'camera_space'].includes(canvas.spaceMode as number | string) ||
      ![0, 'full_screen'].includes(canvas.sizingMode as number | string))
    throw Error('Canvas space or sizing mode is unavailable.');
  if (![1, 'center'].includes(rectangle.horizontalAlignment as number | string) ||
      ![1, 'center'].includes(rectangle.verticalAlignment as number | string))
    throw Error('This rectangle uses a different alignment mode.');
  const canvasWidth = canvas.width, canvasHeight = canvas.height;
  if (typeof canvasWidth !== 'number' || typeof canvasHeight !== 'number' ||
      !Number.isFinite(canvasWidth) || !Number.isFinite(canvasHeight) || canvasWidth <= 0 || canvasHeight <= 0)
    throw Error('Canvas size is unavailable.');
  const width = rectangle.usesFlexibleWidth && (rectangle.width as Unit)?.unit?.unitBase!==20 ? canvasWidth : length(rectangle.width, canvasWidth);
  const height = rectangle.usesFlexibleHeight && (rectangle.height as Unit)?.unit?.unitBase!==20 ? canvasHeight : length(rectangle.height, canvasHeight);
  const positionX = length(rectangle.positionX, canvasWidth);
  const positionY = length(rectangle.positionY, canvasHeight);
  if (![width, height, positionX, positionY].every(Number.isFinite) || width < 0 || height < 0)
    throw Error('Rectangle uses an unsupported size unit.');
  const left = rectangle.pinnedLeft === true, right = rectangle.pinnedRight === true;
  const top = rectangle.pinnedTop === true, bottom = rectangle.pinnedBottom === true;
  if ((left && right) || (top && bottom)) throw Error('Opposing rectangle pins are unavailable.');
  const x = left ? -canvasWidth/2 + width/2 + pinnedOffset(rectangle, 'pinnedLeftValue', canvasWidth) + positionX
    : right ? canvasWidth/2 - width/2 - pinnedOffset(rectangle, 'pinnedRightValue', canvasWidth) + positionX
      : positionX;
  const y = top ? canvasHeight/2 - height/2 - pinnedOffset(rectangle, 'pinnedTopValue', canvasHeight) - positionY
    : bottom ? -canvasHeight/2 + height/2 + pinnedOffset(rectangle, 'pinnedBottomValue', canvasHeight) - positionY
      : -positionY;
  if (!Number.isFinite(x) || !Number.isFinite(y)) throw Error('Rectangle pin offset is unavailable.');
  return {canvasWidth, canvasHeight, width, height, x, y};
}
