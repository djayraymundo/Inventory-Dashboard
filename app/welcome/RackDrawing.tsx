import { FEATURES } from "./features";
import "./rack.css";

// Isometric projection: x runs left and down, y runs right and down, z runs up.
// Shapes are painted back to front and filled with the page blue, so near parts hide far ones.
const COS = Math.cos(Math.PI / 6);
const n = (value: number) => Math.round(value * 10) / 10;
type Point = [number, number, number];

const at = ([x, y, z]: Point) => [n((y - x) * COS), n((x + y) / 2 - z)] as const;
const line = (...points: Point[]) => "M" + points.map((p) => at(p).join(" ")).join("L");
const face = (...points: Point[]) => line(...points) + "Z";

function box(x: number, y: number, z: number, w: number, d: number, h: number) {
  const [X, Y, Z] = [x + w, y + d, z + h];
  return (
    face([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]) +
    face([x, Y, Z], [X, Y, Z], [X, Y, z], [x, Y, z]) +
    face([X, Y, Z], [X, y, Z], [X, y, z], [X, Y, z])
  );
}

const Solid = ({ d }: { d: string }) => <path className="solid" d={d} />;
const Detail = ({ d }: { d: string }) => <path className="detail" d={d} />;

// Text lying on the long front face. It reads toward smaller x.
function FrontText({ p, size = 9, children }: { p: Point; size?: number; children: string }) {
  const [x, y] = at(p);
  return (
    <text className="code" fontSize={size} transform={`matrix(${n(COS * 1000) / 1000} -.5 0 1 ${x} ${y})`}>
      {children}
    </text>
  );
}

function Carton({ x, y, z, w, d, h, plain }: { x: number; y: number; z: number; w: number; d: number; h: number; plain?: boolean }) {
  const [X, Y, Z, m] = [x + w, y + d, z + h, y + d / 2];
  const lx = x + w * 0.12;
  const lw = Math.min(w * 0.42, 40);
  return (
    <>
      <Solid d={box(x, y, z, w, d, h)} />
      <Detail
        d={
          line([x, m - 5, Z], [X, m - 5, Z], [X, m - 5, Z - 17], [X, m + 5, Z - 17], [X, m + 5, Z], [x, m + 5, Z]) +
          line([x, m, Z], [X, m, Z]) +
          (plain
            ? ""
            : face([lx, Y, z + h * 0.5], [lx + lw, Y, z + h * 0.5], [lx + lw, Y, z + h * 0.16], [lx, Y, z + h * 0.16]) +
              line([lx + 4, Y, z + h * 0.41], [lx + lw - 4, Y, z + h * 0.41]) +
              line([lx + 4, Y, z + h * 0.32], [lx + lw - 10, Y, z + h * 0.32]) +
              [0, 3, 5, 9, 11, 15, 18].map((o) => line([lx + 4 + o, Y, z + h * 0.27], [lx + 4 + o, Y, z + h * 0.19])).join("") +
              // Two "this side up" arrows
              [0, 11].map((o) => line([X - 20 + o, Y, z + 8], [X - 20 + o, Y, z + 22]) + line([X - 24 + o, Y, z + 17], [X - 20 + o, Y, z + 22], [X - 16 + o, Y, z + 17])).join(""))
        }
      />
    </>
  );
}

// Open-front parts bin.
function Bin({ x, y, z, w, d, h, code, low, children }: { x: number; y: number; z: number; w: number; d: number; h: number; code: string; low?: boolean; children?: React.ReactNode }) {
  const [X, Y, Z, lip, bend] = [x + w, y + d, z + h, z + h * (low ? 0.3 : 0.52), y + d * 0.5];
  // The level the contents sit at: the floor of the bin when it is nearly empty.
  const level = low ? z + 1 : z + h * 0.35;
  return (
    <>
      <Solid d={face([x, y, Z], [X, y, Z], [X, low ? y : bend, low ? lip : Z], [X, Y, lip], [x, Y, lip], [x, bend, Z])} />
      <Detail
        d={
          line([x, y, Z], [x, y, level], [X, y, level]) +
          line([x, y, level], [x, Y, level]) +
          (low ? "" : line([x + 4, y + 4, Z], [X - 4, y + 4, Z], [X - 4, bend, Z]))
        }
      />
      {low && (
        <>
          <path className="detail minimum" d={line([x, y, z + h * 0.5], [x, Y - 22, z + h * 0.5])} />
          <text className="code" fontSize={14} transform={`matrix(${n(COS * 1000) / 1000} .5 0 1 ${at([x, y + 72, z + h * 0.5 + 6]).join(" ")})`}>
            MIN
          </text>
        </>
      )}
      {children}
      <Solid
        d={
          face([x, Y, lip], [X, Y, lip], [X, Y, z], [x, Y, z]) +
          face([X, y, low ? lip : Z], [X, bend, low ? lip : Z], [X, Y, lip], [X, Y, z], [X, y, z])
        }
      />
      <Detail
        d={
          line([x, Y, lip - 5], [X, Y, lip - 5], ...(low ? [[X, y, lip - 5] as Point] : [[X, bend + 2, Z - 5] as Point, [X, y, Z - 5] as Point])) +
          face([x + 8, Y, lip - (low ? 8 : 10)], [X - 8, Y, lip - (low ? 8 : 10)], [X - 8, Y, z + 4], [x + 8, Y, z + 4]) +
          line([X, y + 12, z + 10], [X, Y - 14, z + 10])
        }
      />
      <FrontText p={[X - 13, Y, z + (low ? 7 : 11)]} size={w > 100 ? 13 : 9}>
        {code}
      </FrontText>
    </>
  );
}

function Bolt({ p, turn }: { p: Point; turn: number }) {
  const [x, y] = at(p);
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(1.25)`}>
      <path className="solid thin" d="M4-3.6H27L29-2V2L27 3.6H4Z" />
      <path className="detail" d="M12-3.6L10.5 3.6M15.5-3.600L14 3.600M19-3.600L17.5 3.600M22.5-3.600L21 3.600M26-3.600L24.5 3.6" />
      <path className="solid thin" d="M-3-7.500L3-7.500L5-4V4L3 7.500H-3L-5 4V-4ZM-5-3.500H5M-5 3.500H5" />
    </g>
  );
}

// A hex nut lying flat.
function Nut({ x, y, z }: { x: number; y: number; z: number }) {
  const corner = (i: number, r: number, up: number): Point => [x + r * Math.cos((i * Math.PI) / 3), y + r * Math.sin((i * Math.PI) / 3), z + up];
  const ring = (r: number, up: number) => face(...[0, 1, 2, 3, 4, 5].map((i) => corner(i, r, up)));
  return (
    <>
      <Solid d={[0, 1, 2, 3, 4, 5].map((i) => face(corner(i, 15, 0), corner(i + 1, 15, 0), corner(i + 1, 15, 11), corner(i, 15, 11))).join("")} />
      <Solid d={ring(15, 11)} />
      <Detail d={ring(8, 11) + ring(6.5, 11)} />
    </>
  );
}

const RX = Math.SQRT2 * COS;
const RY = Math.SQRT1_2;

// Upright cylinder: a drum, or a roll when `core` is set.
function Cylinder({ x, y, z, r, h, core }: { x: number; y: number; z: number; r: number; h: number; core?: boolean }) {
  const [cx, bottom] = at([x, y, z]);
  const top = n(bottom - h);
  const [rx, ry] = [n(r * RX), n(r * RY)];
  const ring = (cy: number, scale = 1) =>
    `M${n(cx - rx * scale)} ${n(cy)}a${n(rx * scale)} ${n(ry * scale)} 0 1 0 ${n(2 * rx * scale)} 0a${n(rx * scale)} ${n(ry * scale)} 0 1 0 ${n(-2 * rx * scale)} 0Z`;
  const arc = (cy: number) => `M${n(cx - rx)} ${n(cy)}a${rx} ${ry} 0 0 0 ${2 * rx} 0`;
  return (
    <>
      <Solid d={`M${n(cx - rx)} ${top}V${bottom}a${rx} ${ry} 0 0 0 ${2 * rx} 0V${top}Z`} />
      <Solid d={ring(top)} />
      <Detail
        d={
          core
            ? ring(top, 0.8) + ring(top, 0.6) + ring(top, 0.42) + ring(top, 0.3) + arc(top + 4)
            : ring(top, 0.88) +
              arc(top + 5) + arc(top + h * 0.33) + arc(top + h * 0.33 + 5) + arc(top + h * 0.66) + arc(top + h * 0.66 + 5) + arc(bottom - 5) +
              `M${n(cx - rx * 0.5)} ${top}a6 3.5 0 1 0 12 0a6 3.5 0 1 0-12 0M${n(cx + rx * 0.4)} ${n(top + 3)}a3.5 2 0 1 0 7 0a3.5 2 0 1 0-7 0`
        }
      />
    </>
  );
}

const W = 500;
const D = 160;
const H = 440;
const MID = 244;
const SHELVES = [30, 162, 326];

function Post({ x, y, plain }: { x: number; y: number; plain?: boolean }) {
  const slots = [];
  for (let z = 16; z < H - 6; z += 13) slots.push(line([x + 3.5, y + 11, z], [x + 7.5, y + 11, z]) + line([x + 11, y + 3.5, z], [x + 11, y + 7.5, z]));
  return (
    <>
      <Solid d={box(x - 3, y - 3, 0, 17, 17, 4) + box(x, y, 4, 11, 11, H - 4)} />
      {!plain && <Detail d={slots.join("")} />}
    </>
  );
}

function Shelf({ z }: { z: number }) {
  const rivets = [6, W - 8].map((x) => line([x, D, z - 5], [x + 3, D, z - 5]) + line([x, D, z - 11], [x + 3, D, z - 11])).join("");
  return (
    <>
      <Solid d={box(0, 0, z - 16, W, D, 16)} />
      <Detail d={line([0, D, z - 3], [W, D, z - 3], [W, 0, z - 3]) + line([0, D, z - 13], [W, D, z - 13], [W, 0, z - 13]) + rivets} />
    </>
  );
}

function ShelfLabel({ x, z, children }: { x: number; z: number; children: string }) {
  return (
    <>
      <Solid d={face([x, D, z + 2], [x + 54, D, z + 2], [x + 54, D, z - 18], [x, D, z - 18])} />
      <FrontText p={[x + 47, D, z - 12]} size={12}>
        {children}
      </FrontText>
    </>
  );
}

// A flat brace on the open end of the rack.
const brace = (y1: number, z1: number, y2: number, z2: number) =>
  face([W + 4, y1, z1 + 4], [W + 4, y2, z2 + 4], [W + 4, y2, z2 - 4], [W + 4, y1, z1 - 4]);

function Part({ no, children }: { no: number; children: React.ReactNode }) {
  return <g className={`part part-${no}`}>{children}</g>;
}

// A shelf tag with its leader line. Links to the matching feature, so it works without JavaScript.
function Tag({ no, to, tag, moved = [0, 0] }: { no: number; to: Point; tag: [number, number]; moved?: [number, number] }) {
  const x = n(at(to)[0] + moved[0]);
  const y = n(at(to)[1] + moved[1]);
  const feature = FEATURES[no - 1];
  return (
    <a href={`#feature-${no}`} data-ref={no} aria-label={`${no}. ${feature.title}`} className="tag">
      <path className="leader" d={`M${x} ${y}L${tag[0]} ${tag[1]}`} />
      <circle className="leader-end" cx={x} cy={y} r="4" />
      <g transform={`translate(${tag[0]} ${tag[1]})`}>
        <g className="tag-face">
          <rect className="tag-hit" x="-30" y="-28" width="60" height="56" />
          <path className="tag-card" d="M-21-13L-13-20H21V20H-21Z" />
          <circle className="tag-hole" cx="-12" cy="-11" r="2.6" />
          <text className="tag-number" textAnchor="middle" x="2" y="11">
            {no}
          </text>
        </g>
      </g>
    </a>
  );
}

function Pallet() {
  return (
    <>
      {[0, 78, 156].map((y) => (
        <Solid key={y} d={box(-290, 190 + y, 0, 190, 18, 5)} />
      ))}
      {[0, 78, 156].flatMap((y) => [0, 82, 164].map((x) => <Solid key={`${x}-${y}`} d={box(-290 + x, 190 + y, 5, 26, 18, 14)} />))}
      {[0, 30, 60, 90, 120, 150].map((y) => (
        <Solid key={y} d={box(-290, 190 + y, 19, 190, 24, 6)} />
      ))}
      <Carton x={-286} y={194} z={25} w={88} d={80} h={62} plain />
      <Carton x={-194} y={194} z={25} w={88} d={80} h={62} plain />
      <Carton x={-286} y={278} z={25} w={88} d={80} h={62} />
      <Carton x={-194} y={278} z={25} w={88} d={80} h={62} />
      <Carton x={-286} y={194} z={87} w={88} d={80} h={62} plain />
      <Carton x={-194} y={194} z={87} w={88} d={80} h={62} plain />
      <Carton x={-286} y={278} z={87} w={88} d={80} h={62} />
      <Carton x={-194} y={278} z={87} w={88} d={80} h={62} />
      <Carton x={-262} y={214} z={149} w={112} d={98} h={54} />
    </>
  );
}

// Where the pallet and drums stand: beside the rack, or in front of it on phones.
const PALLET = { wide: [-1530, 276], tall: [-388, 440] } satisfies Placement;
const DRUMS = { wide: [-130, 40], tall: [276, 280] } satisfies Placement;
type Placement = { wide: [number, number]; tall: [number, number] };
const floor = ({ wide, tall }: Placement) =>
  ({ "--wide": `translate(${wide[0]}px, ${wide[1]}px)`, "--tall": `translate(${tall[0]}px, ${tall[1]}px)` }) as React.CSSProperties;

export default function RackDrawing({ tags = true }: { tags?: boolean }) {
  const [z0, z1, z2] = SHELVES;
  return (
    <svg
      className="rack"
      viewBox="-1292 -446 1482 870"
      {...(tags
        ? { role: "group", "aria-label": "Line drawing of a warehouse rack. Seven numbered tags link to the features listed below it." }
        : { "aria-hidden": true })}
    >
      <g className="rise" style={{ "--i": 0 } as React.CSSProperties}>
        <Post x={0} y={0} />
        <Post x={MID} y={0} />
        <Post x={W - 11} y={0} />
        <Shelf z={z0} />
      </g>

      <g className="rise" style={{ "--i": 2 } as React.CSSProperties}>
        <Carton x={18} y={24} z={z0} w={104} d={118} h={92} />
        <Carton x={134} y={30} z={z0} w={100} d={110} h={64} />
        <Carton x={266} y={30} z={z0} w={92} d={108} h={48} plain />
        <Carton x={270} y={34} z={z0 + 48} w={84} d={98} h={42} />
        <Carton x={372} y={22} z={z0} w={112} d={120} h={98} />
      </g>

      <g className="rise" style={{ "--i": 1 } as React.CSSProperties}>
        <Shelf z={z1} />
      </g>
      <g className="rise" style={{ "--i": 3 } as React.CSSProperties}>
        <Part no={2}>
          <Bin x={18} y={14} z={z1} w={142} d={142} h={92} code="BOLTS M8">
            <Bolt p={[34, 50, z1 + 46]} turn={18} />
            <Bolt p={[66, 34, z1 + 46]} turn={-24} />
            <Bolt p={[104, 32, z1 + 45]} turn={30} />
            <Bolt p={[130, 48, z1 + 44]} turn={118} />
            <Bolt p={[44, 82, z1 + 48]} turn={-38} />
            <Bolt p={[82, 66, z1 + 54]} turn={12} />
            <Bolt p={[118, 78, z1 + 49]} turn={-14} />
            <Bolt p={[34, 116, z1 + 48]} turn={24} />
            <Bolt p={[66, 104, z1 + 55]} turn={64} />
            <Bolt p={[96, 106, z1 + 54]} turn={-30} />
            <Bolt p={[132, 116, z1 + 48]} turn={146} />
            <Bolt p={[54, 134, z1 + 50]} turn={-12} />
            <Bolt p={[104, 134, z1 + 50]} turn={20} />
          </Bin>
        </Part>
        <Bin x={170} y={28} z={z1} w={66} d={126} h={78} code="CLIPS">
          <Detail
            d={[[182, 50], [200, 46], [220, 54], [186, 70], [208, 72], [226, 84], [184, 92], [204, 96], [222, 108], [186, 116], [206, 120], [192, 138], [218, 134]]
              .map(([x, y]) => {
                const [cx, cy] = at([x, y, z1 + 42]);
                return `M${n(cx - 6)} ${n(cy + 3)}l8-6a3 3 0 0 1 4 4l-8 6a2 2 0 0 1-3-3l6-5`;
              })
              .join("")}
          />
        </Bin>
        <Bin x={266} y={28} z={z1} w={66} d={126} h={78} code="TAPE">
          <Cylinder x={284} y={50} z={z1 + 32} r={15} h={14} core />
          <Cylinder x={314} y={66} z={z1 + 32} r={15} h={14} core />
          <Cylinder x={284} y={88} z={z1 + 32} r={15} h={14} core />
          <Cylinder x={314} y={104} z={z1 + 30} r={15} h={14} core />
          <Cylinder x={284} y={126} z={z1 + 28} r={15} h={14} core />
        </Bin>
        <Part no={3}>
          <Bin x={344} y={14} z={z1} w={142} d={142} h={92} code="NUTS M8" low>
            <Nut x={436} y={40} z={z1 + 1} />
            <Nut x={366} y={86} z={z1 + 1} />
          </Bin>
        </Part>
      </g>

      <g className="rise" style={{ "--i": 2 } as React.CSSProperties}>
        <Shelf z={z2} />
      </g>
      <g className="rise" style={{ "--i": 4 } as React.CSSProperties}>
        <Carton x={18} y={20} z={z2} w={96} d={116} h={74} />
        <Carton x={126} y={28} z={z2} w={106} d={112} h={52} />
        <Carton x={134} y={36} z={z2 + 52} w={84} d={92} h={38} plain />
        <Carton x={266} y={26} z={z2} w={104} d={114} h={48} />
        <Cylinder x={412} y={46} z={z2} r={25} h={86} core />
        <Cylinder x={458} y={62} z={z2} r={25} h={86} core />
        <Cylinder x={418} y={112} z={z2} r={25} h={86} core />
      </g>

      <g className="rise" style={{ "--i": 3 } as React.CSSProperties}>
        <Post x={0} y={D - 5} />
        <Post x={MID} y={D - 5} />
        <Solid d={brace(8, 144, D, 144) + brace(8, 340, D, 424) + brace(8, 428, D, 428)} />
        <Post x={W - 11} y={D - 5} />
      </g>

      <g className="rise" style={{ "--i": 5 } as React.CSSProperties}>
        <Part no={1}>
          <ShelfLabel x={60} z={z2}>A1-03</ShelfLabel>
          <ShelfLabel x={350} z={z2}>A2-03</ShelfLabel>
          <ShelfLabel x={60} z={z1}>A1-02</ShelfLabel>
          <ShelfLabel x={350} z={z1}>A2-02</ShelfLabel>
          <ShelfLabel x={60} z={z0}>A1-01</ShelfLabel>
          <ShelfLabel x={350} z={z0}>A2-01</ShelfLabel>
        </Part>
        <Part no={6}>
          <Solid d={box(W + 6, 44, 32, 4, 74, 104)} />
          <Solid d={face([W + 11, 112, 122], [W + 11, 50, 122], [W + 11, 50, 38], [W + 11, 112, 38])} />
          <Detail
            d={
              [112, 101, 90, 79, 68, 57, 47].map((z) => line([W + 11, 112, z], [W + 11, 50, z])).join("") +
              [97, 82, 68].map((y) => line([W + 11, y, 112], [W + 11, y, 38])).join("")
            }
          />
          <Solid d={box(W + 10, 66, 126, 5, 30, 24)} />
        </Part>
      </g>

      <g className="floor" style={floor(PALLET)}>
        <g className="rise" style={{ "--i": 6 } as React.CSSProperties}>
          <Part no={4}>
            <Pallet />
          </Part>
        </g>
      </g>
      <g className="floor" style={floor(DRUMS)}>
        <g className="rise" style={{ "--i": 7 } as React.CSSProperties}>
          <Part no={5}>
            {[[568, -30], [690, -30], [690, -152]].map(([x, y]) => (
              <Cylinder key={`${x}${y}`} x={x} y={y} z={0} r={8} h={12} />
            ))}
            <Solid d={box(556, -164, 12, 146, 146, 9)} />
            <Cylinder x={596} y={-124} z={21} r={33} h={104} />
            <Cylinder x={666} y={-124} z={21} r={33} h={104} />
            <Cylinder x={596} y={-54} z={21} r={33} h={104} />
            <Cylinder x={666} y={-54} z={21} r={33} h={104} />
          </Part>
        </g>
      </g>

      {/* Dimension line under the whole rack */}
      <g className="rise" style={{ "--i": 7 } as React.CSSProperties}>
        <Part no={7}>
          <Detail
            d={
              line([0, D + 34, 0], [W, D + 34, 0]) +
              line([0, D + 12, 0], [0, D + 42, 0]) +
              line([W, D + 12, 0], [W, D + 42, 0]) +
              line([12, D + 28, 0], [0, D + 34, 0], [12, D + 40, 0]) +
              line([W - 12, D + 28, 0], [W, D + 34, 0], [W - 12, D + 40, 0])
            }
          />
        </Part>
      </g>

      {/* Wide screens keep the tags beside the scene; phones pull them in around the taller arrangement. */}
      {tags && (
        <>
          <g className="tags tags-wide">
            <Tag no={1} to={[59, D, z0 - 8]} tag={[166, 176]} />
            <Tag no={2} to={[24, 156, z1 + 30]} tag={[168, -96]} />
            <Tag no={3} to={[436, 40, z1 + 12]} tag={[-512, -70]} />
            <Tag no={6} to={[W + 11, 56, 96]} tag={[-512, 78]} />
            <Tag no={7} to={[250, D + 34, 0]} tag={[24, 330]} />
            <Tag no={4} to={[-226, 278, 180]} moved={PALLET.wide} tag={[-925, 10]} />
            <Tag no={5} to={[596, -54, 112]} moved={DRUMS.wide} tag={[-640, 20]} />
          </g>
          <g className="tags tags-tall">
            <Tag no={1} to={[59, D, z0 - 8]} tag={[160, 150]} />
            <Tag no={2} to={[24, 156, z1 + 30]} tag={[160, -150]} />
            <Tag no={3} to={[436, 40, z1 + 12]} tag={[-454, -170]} />
            <Tag no={6} to={[W + 11, 56, 96]} tag={[-454, 20]} />
            <Tag no={7} to={[W, D + 34, 0]} tag={[-454, 290]} />
            <Tag no={4} to={[-226, 278, 180]} moved={PALLET.tall} tag={[160, 230]} />
            <Tag no={5} to={[666, -54, 90]} moved={DRUMS.tall} tag={[-454, 372]} />
          </g>
        </>
      )}
    </svg>
  );
}

const SKETCHES = {
  bin: { viewBox: "-128 -96 256 242", className: "h-24", art: <Bin x={0} y={0} z={0} w={142} d={142} h={92} code="" /> },
  pallet: { viewBox: "247 -231 323 367", className: "h-28", art: <Pallet /> },
  rack: {
    viewBox: "-440 -446 586 782",
    className: "h-44",
    art: (
      <>
        <Post x={0} y={0} plain />
        <Post x={MID} y={0} plain />
        <Post x={W - 11} y={0} plain />
        {SHELVES.map((z) => (
          <Shelf key={z} z={z} />
        ))}
        <Post x={0} y={D - 5} plain />
        <Post x={MID} y={D - 5} plain />
        <Solid d={brace(8, 144, D, 144) + brace(8, 340, D, 424) + brace(8, 428, D, 428)} />
        <Post x={W - 11} y={D - 5} plain />
      </>
    ),
  },
};

// One small part of the drawing, in blue on white, for empty places in the signed-in app.
export function RackSketch({ part }: { part: keyof typeof SKETCHES }) {
  const { viewBox, className, art } = SKETCHES[part];
  return (
    <svg className={`rack sketch ${className}`} viewBox={viewBox} aria-hidden="true">
      {art}
    </svg>
  );
}
