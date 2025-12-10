<template>
  <div ref="container" class="three-bg"></div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'

const container = ref(null)
let scene, camera, renderer, particles, animationId

const init = () => {
  // 场景
  scene = new THREE.Scene()
  
  // 相机
  camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000)
  camera.position.z = 50
  
  // 渲染器
  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(window.devicePixelRatio)
  container.value.appendChild(renderer.domElement)
  
  // 创建粒子系统
  const particleCount = 2000
  const geometry = new THREE.BufferGeometry()
  const positions = new Float32Array(particleCount * 3)
  const colors = new Float32Array(particleCount * 3)
  
  const color1 = new THREE.Color('#8b5cf6') // 紫罗兰
  const color2 = new THREE.Color('#3b82f6') // 科技蓝
  const color3 = new THREE.Color('#f472b6') // 霓虹粉
  
  for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3
    positions[i3] = (Math.random() - 0.5) * 200
    positions[i3 + 1] = (Math.random() - 0.5) * 200
    positions[i3 + 2] = (Math.random() - 0.5) * 200
    
    // 随机颜色
    const colorChoice = Math.random()
    let color
    if (colorChoice < 0.33) color = color1
    else if (colorChoice < 0.66) color = color2
    else color = color3
    
    colors[i3] = color.r
    colors[i3 + 1] = color.g
    colors[i3 + 2] = color.b
  }
  
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  
  const material = new THREE.PointsMaterial({
    size: 0.6,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending
  })
  
  particles = new THREE.Points(geometry, material)
  scene.add(particles)
  
  // 添加连线效果
  const lineGeometry = new THREE.BufferGeometry()
  const linePositions = new Float32Array(300 * 3)
  for (let i = 0; i < 300; i++) {
    const i3 = i * 3
    linePositions[i3] = (Math.random() - 0.5) * 150
    linePositions[i3 + 1] = (Math.random() - 0.5) * 150
    linePositions[i3 + 2] = (Math.random() - 0.5) * 150
  }
  lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3))
  
  const lineMaterial = new THREE.LineBasicMaterial({
    color: 0x8b5cf6,
    transparent: true,
    opacity: 0.1
  })
  
  const lines = new THREE.LineSegments(lineGeometry, lineMaterial)
  scene.add(lines)
  
  animate()
}

const animate = () => {
  animationId = requestAnimationFrame(animate)
  
  // 粒子旋转
  particles.rotation.x += 0.0003
  particles.rotation.y += 0.0005
  
  // 相机轻微移动
  const time = Date.now() * 0.0001
  camera.position.x = Math.sin(time) * 5
  camera.position.y = Math.cos(time) * 3
  
  renderer.render(scene, camera)
}

const handleResize = () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
}

onMounted(() => {
  init()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  cancelAnimationFrame(animationId)
  renderer?.dispose()
})
</script>

<style scoped>
.three-bg {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
  background: 
    radial-gradient(ellipse 80% 50% at 20% 40%, rgba(139, 92, 246, 0.15) 0%, transparent 50%),
    radial-gradient(ellipse 60% 40% at 80% 60%, rgba(6, 182, 212, 0.1) 0%, transparent 50%),
    radial-gradient(ellipse 50% 30% at 50% 80%, rgba(244, 114, 182, 0.08) 0%, transparent 50%),
    linear-gradient(180deg, #0f0a1e 0%, #0f172a 50%, #0a0f1a 100%);
}
</style>
