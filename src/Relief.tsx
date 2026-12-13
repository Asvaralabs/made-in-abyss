import { Canvas, useLoader } from '@react-three/fiber'
import { useMemo, useEffect, Component, type ReactNode, Suspense } from 'react'
import * as THREE from 'three'
import { art, plates, terrain, STEP, W, scale, type View, type Size } from './world'

const vertexShader = `
 varying vec2 tex;
 varying vec3 norm;
 uniform float slope;
 void main(){
   tex = uv;
   norm = normal;
   vec3 p = position;
   p.xy += vec2(slope,abs(slope)*.65) * p.z;
   gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
 }`
const fragmentShader = `
 varying vec2 tex;
 varying vec3 norm;
 uniform sampler2D sheet;
 uniform float slope, fade;
 void main(){
   vec3 light=normalize(vec3(-.6+1.2*slope,.65,.78));
   vec3 c=texture2D(sheet,tex).rgb;
   float lum=dot(normalize(norm),light);
   c *= .72+.44*lum;
   float alpha=mix(1.,smoothstep(0.,116./1536.,1.-tex.y),fade);
   gl_FragColor=vec4(c,alpha);
   #include <colorspace_fragment>
 }`
function Plate({ i, tilt }: { i: number; tilt: number }) {
  const map = useLoader(THREE.TextureLoader, art(i))
  map.colorSpace = THREE.SRGBColorSpace
  const geom = useMemo(() => {
    const g = new THREE.PlaneGeometry(W, 1536, 160, 240)
    const pos = g.attributes.position
    for (let j = 0; j < pos.count; j++)
      pos.setZ(j, terrain(pos.getX(j) + 512, 768 - pos.getY(j) + i * STEP))
    g.computeVertexNormals()
    return g
  }, [i])
  useEffect(() => () => geom.dispose(), [geom])
  const uniforms = useMemo(
    () => ({ sheet: { value: map }, slope: { value: tilt }, fade: { value: i ? 1 : 0 } }),
    [map, tilt, i],
  )
  return (
    <mesh position={[512, -i * STEP - 768, 0]} geometry={geom} renderOrder={i} frustumCulled={false}>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}
class Boundary extends Component<{ fail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.fail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
export default function Relief({
  v,
  s,
  tilt,
  fail,
}: {
  v: View
  s: Size
  tilt: number
  fail: () => void
}) {
  const k = scale(s, v.z)
  return (
    <div className="relief">
      <Boundary fail={fail}>
        <Canvas
          orthographic
          camera={{ position: [0, 0, 1000], near: 0.01, far: 3000 }}
          dpr={[1, 2]}
          frameloop="demand"
          gl={{ alpha: true, antialias: true }}
          onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', fail, { once: true })}
        >
          <group position={[-v.x * k, v.y * k, 0]} scale={[k, k, 1]}>
            {plates.map((p, i) => (
              <Suspense key={p} fallback={null}>
                <Plate i={i} tilt={tilt} />
              </Suspense>
            ))}
          </group>
        </Canvas>
      </Boundary>
    </div>
  )
}
