<template>
  <div class="app">
    <ThreeBackground />
    
    <div class="main-container">
      <!-- 顶部标题 -->
      <header class="app-header">
        <div class="logo">
          <div class="logo-icon">
            <el-icon :size="28"><VideoPlay /></el-icon>
          </div>
          <span class="logo-text">AI分镜审核系统</span>
        </div>
        <div class="header-actions">
          <el-button type="success" @click="confirmAll" :disabled="allConfirmed" round class="action-btn">
            <el-icon><Check /></el-icon>
            全部确认
          </el-button>
          <el-button type="primary" @click="submitAll" round class="action-btn">
            <el-icon><Upload /></el-icon>
            提交输出
          </el-button>
        </div>
      </header>
      
      <!-- 章节文本区域 -->
      <section class="chapter-section glass-panel">
        <div class="section-header">
          <div class="header-left">
            <el-icon class="section-icon"><Document /></el-icon>
            <span>章节文本</span>
          </div>
          <el-tag effect="dark" round color="#334155" style="border:none">共 {{ storyboards.length }} 个分镜</el-tag>
        </div>
        
        <!-- 小说名和章节号 -->
        <div class="meta-inputs">
          <div class="meta-item">
            <span class="meta-label">小说名称</span>
            <el-input v-model="novelName" placeholder="请输入小说名称" class="meta-input" />
          </div>
          <div class="meta-item">
            <span class="meta-label">章节号</span>
            <el-input v-model="chapterNumber" class="meta-input chapter-num" />
          </div>
          <div class="meta-item">
            <span class="meta-label">process</span>
            <el-input-number v-model="processCount" :min="1" :max="50" class="meta-input process-num" />
          </div>
        </div>
        
        <div class="input-wrapper">
          <el-input
            v-model="chapterText"
            type="textarea"
            :rows="5"
            placeholder="请输入章节文案/剧本内容..."
            class="chapter-input"
            resize="none"
          />
          <div class="input-glow"></div>
        </div>
        <div class="chapter-actions">
          <el-button type="primary" @click="generateStoryboards" :loading="generating" size="large" round class="generate-btn">
            <el-icon><MagicStick /></el-icon>
            AI拆分分镜
          </el-button>
        </div>
      </section>
      
      <!-- 分镜卡片列表 -->
      <section class="storyboard-section glass-panel">
        <div class="section-header">
          <div class="header-left">
            <el-icon class="section-icon"><Grid /></el-icon>
            <span>分镜列表</span>
          </div>
          <el-button size="small" @click="addStoryboard" round plain class="add-btn">
            <el-icon><Plus /></el-icon>
            新增分镜
          </el-button>
        </div>
        
        <transition-group name="list" tag="div" class="storyboard-list" v-if="storyboards.length">
          <StoryboardCard
            v-for="item in storyboards"
            :key="item.id"
            :data="item"
            @update="handleUpdate"
            @delete="handleDelete"
            @regenerate="handleRegenerate"
            @confirm="handleConfirm"
            @generateVoice="handleGenerateVoice"
          />
        </transition-group>
        
        <div v-else class="empty-state">
          <el-empty description="暂无分镜" :image-size="200" />
          <p class="empty-tip">请输入文本后点击「AI拆分分镜」开始创作</p>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { 
  VideoPlay, Check, Upload, Document, MagicStick, 
  Grid, Plus 
} from '@element-plus/icons-vue'
import ThreeBackground from './components/ThreeBackground.vue'
import StoryboardCard from './components/StoryboardCard.vue'
import cozeApi from './api/coze'

// 是否启用扣子 API（开发时可关闭，使用模拟数据）
const USE_COZE_API = true
const generating = ref(false)

// 输入字段
const novelName = ref('')
const chapterNumber = ref('')
const chapterText = ref('')
const processCount = ref(1)

// 当前分镜批次编号（用于整章配音）
const voiceBatchNumber = ref(null)

// 分镜数据
const storyboards = ref([
  {
    id: 1,
    number: 1,
    character: '年轻女画家，穿着白色连衣裙，手持画板',
    scene: '宁静小镇的河边，阳光明媚，柳树依依',
    voice: '在一个宁静的小镇上，住着一位年轻的画家。',
    storyboard: '小镇河边场景',
    img_url: 'https://picsum.photos/400/300?random=1',
    video_url: '',
    mp3_url: '',
    status: 'pending'
  },
  {
    id: 2,
    number: 2,
    character: '女画家专注作画的侧脸特写',
    scene: '河边草地，画架前，背景是流水和远山',
    voice: '她每天都会在河边写生，捕捉大自然的美丽。',
    storyboard: '画家写生场景',
    img_url: 'https://picsum.photos/400/300?random=2',
    video_url: '',
    mp3_url: '',
    status: 'pending'
  },
  {
    id: 3,
    number: 3,
    character: '神秘旅人，戴着斗篷，面容模糊',
    scene: '傍晚时分，夕阳西下，两人在河边相遇',
    voice: '有一天，她遇到了一位神秘的旅人。',
    storyboard: '相遇场景',
    img_url: 'https://picsum.photos/400/300?random=3',
    video_url: '',
    mp3_url: '',
    status: 'pending'
  }
])

const allConfirmed = computed(() => {
  return storyboards.value.every(item => item.status === 'confirmed')
})

/**
 * AI 拆分分镜
 */
const generateStoryboards = async () => {
  if (!chapterText.value.trim()) {
    ElMessage.warning('请先输入章节文本')
    return
  }
  
  generating.value = true
  
  try {
    if (USE_COZE_API) {
      // 调用扣子工作流
      const { storyboards: sbList, number } = await cozeApi.splitStoryboards({
        chapter: chapterNumber.value,
        input: chapterText.value,
        novelName: novelName.value,
        processCount: processCount.value,
      })

      // 保存本次分镜/配音批次编号，用于后续整章配音
      voiceBatchNumber.value = number
      
      // 处理返回的分镜数据（兼容多种格式）
      storyboards.value = sbList.map((item, index) => ({
        id: Date.now() + index,
        number: index + 1,
        // 兼容 role/character 字段
        character: item.character || item.role || '',
        // 兼容 scene_description/scene/image_prompt 字段
        scene: item.scene || item.scene_description || item.image_prompt || '',
        // 兼容 dialogue/voice/narration 字段
        voice: item.voice || item.dialogue || item.narration || '',
        // 兼容 subtitle/storyboard 字段
        storyboard: item.storyboard || item.subtitle || '',
        img_url: item.img_url || '',
        video_url: item.video_url || '',
        mp3_url: item.mp3_url || '',
        status: 'pending'
      }))
      
      ElMessage.success(`已拆分为 ${sbList.length} 个分镜`)
    } else {
      // 模拟生成
      await new Promise(resolve => setTimeout(resolve, 1500))
      ElMessage.success('分镜拆分完成（模拟）')
    }
  } catch (error) {
    console.error('Generate error:', error)
    ElMessage.error('分镜拆分失败: ' + error.message)
  } finally {
    generating.value = false
  }
}

/**
 * 新增空白分镜
 */
const addStoryboard = () => {
  const newId = Math.max(...storyboards.value.map(s => s.id), 0) + 1
  storyboards.value.push({
    id: newId,
    number: storyboards.value.length + 1,
    character: '',
    scene: '',
    voice: '',
    storyboard: '',
    img_url: '',
    video_url: '',
    mp3_url: '',
    status: 'pending'
  })
}

/**
 * 更新分镜数据
 */
const handleUpdate = (data) => {
  const index = storyboards.value.findIndex(s => s.id === data.id)
  if (index !== -1) {
    storyboards.value[index] = { ...storyboards.value[index], ...data }
  }
}

/**
 * 删除分镜
 */
const handleDelete = async (id) => {
  try {
    await ElMessageBox.confirm('确定删除该分镜吗？', '提示', {
      type: 'warning'
    })
    storyboards.value = storyboards.value.filter(s => s.id !== id)
    // 重新编号
    storyboards.value.forEach((s, i) => s.number = i + 1)
    ElMessage.success('删除成功')
  } catch {
    // 取消
  }
}

/**
 * 生成整章配音，并将 mp3_url 映射到每条分镜
 */
const handleGenerateVoice = async () => {
  // voiceBatchNumber 为 null 或 undefined 说明还没有调用过拆分工作流
  if (voiceBatchNumber.value == null) {
    ElMessage.warning('请先生成分镜')
    return
  }

  try {
    if (USE_COZE_API) {
      const { voices, urls } = await cozeApi.generateVoice(voiceBatchNumber.value)

      storyboards.value = storyboards.value.map((s, index) => {
        const voiceItem = Array.isArray(voices) ? voices[index] : null
        const mp3 = Array.isArray(urls) ? urls[index] : urls

        return {
          ...s,
          // 如果工作流返回了更精确的台词文本，则覆盖原有 voice
          voice: voiceItem && typeof voiceItem === 'object' ? (voiceItem.text || s.voice) : s.voice,
          mp3_url: mp3 || s.mp3_url,
        }
      })

      ElMessage.success('整章配音生成成功')
    } else {
      // 模拟：不调用实际接口
      storyboards.value = storyboards.value.map(s => ({
        ...s,
        mp3_url: s.mp3_url || '',
      }))
    }
  } catch (error) {
    console.error('Generate voice error:', error)
    ElMessage.error('配音生成失败: ' + error.message)
  }
}

/**
 * 重新生成图片/视频（抽卡）
 */
const handleRegenerate = async ({ id, type }) => {
  const index = storyboards.value.findIndex(s => s.id === id)
  if (index === -1) return
  
  const item = storyboards.value[index]
  
  try {
    if (USE_COZE_API) {
      if (type === 'image') {
        // 调用扣子生成图片
        const imgUrl = await cozeApi.regenerateImage({
          character: item.character,
          scene: item.scene,
        })
        storyboards.value[index].img_url = imgUrl
      } else if (type === 'video') {
        // 调用扣子生成视频
        const videoUrl = await cozeApi.regenerateVideo({
          img_url: item.img_url,
          voice: item.voice,
        })
        storyboards.value[index].video_url = videoUrl
      }
    } else {
      // 模拟生成
      const random = Math.random()
      if (type === 'image') {
        storyboards.value[index].img_url = `https://picsum.photos/400/300?random=${random}`
      } else if (type === 'video') {
        // 模拟视频 URL
        storyboards.value[index].video_url = ''
      }
    }
  } catch (error) {
    console.error('Regenerate error:', error)
    ElMessage.error('生成失败: ' + error.message)
  }
}

/**
 * 确认单个分镜
 */
const handleConfirm = (id) => {
  const index = storyboards.value.findIndex(s => s.id === id)
  if (index !== -1) {
    storyboards.value[index].status = 'confirmed'
  }
}

/**
 * 确认全部分镜
 */
const confirmAll = () => {
  storyboards.value.forEach(s => s.status = 'confirmed')
  ElMessage.success('已确认全部分镜')
}

/**
 * 提交所有分镜
 */
const submitAll = async () => {
  const pending = storyboards.value.filter(s => s.status !== 'confirmed')
  if (pending.length > 0) {
    try {
      await ElMessageBox.confirm(
        `还有 ${pending.length} 个分镜未确认，确定提交吗？`, 
        '提示',
        { type: 'warning' }
      )
    } catch {
      return
    }
  }
  
  // 整理提交数据
  const submitData = storyboards.value.map(s => ({
    number: s.number,
    character: s.character,
    scene: s.scene,
    voice: s.voice,
    img_url: s.img_url,
    video_url: s.video_url,
    mp3_url: s.mp3_url,
  }))
  
  console.log('Submit data:', submitData)
  
  // TODO: 可以在这里调用后端 API 保存数据
  // await saveToDatabase(submitData)
  
  ElMessage.success('提交成功！')
}
</script>

<style>
:root {
  --primary-color: #8b5cf6;
  --secondary-color: #06b6d4;
  --accent-color: #f472b6;
  --primary-glow: rgba(139, 92, 246, 0.5);
  --bg-dark: #0f172a;
  --glass-bg: rgba(30, 41, 59, 0.4);
  --glass-border: rgba(255, 255, 255, 0.08);
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Noto Sans SC', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  background: var(--bg-dark);
  color: #e2e8f0;
  min-height: 100vh;
  overflow-x: hidden;
}

/* 自定义滚动条 */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.2);
}

::-webkit-scrollbar-thumb {
  background: #334155;
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: #475569;
}

.app {
  min-height: 100vh;
}

.main-container {
  position: relative;
  z-index: 1;
  max-width: 1400px;
  margin: 0 auto;
  padding: 24px 40px;
}

/* Header Styles */
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 32px;
  background: rgba(15, 23, 42, 0.7);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(139, 92, 246, 0.15);
  border-radius: 24px;
  margin-bottom: 32px;
  position: sticky;
  top: 24px;
  z-index: 100;
  box-shadow: 0 4px 30px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05);
}

.logo {
  display: flex;
  align-items: center;
  gap: 16px;
}

.logo-icon {
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 0 20px rgba(139, 92, 246, 0.4);
  color: #fff;
}

.logo-text {
  font-size: 24px;
  font-weight: 800;
  background: linear-gradient(to right, #ffffff, #94a3b8);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  letter-spacing: -0.5px;
}

.header-actions {
  display: flex;
  gap: 16px;
}

.action-btn {
  font-weight: 600;
  letter-spacing: 0.5px;
  padding: 10px 24px;
}

/* Section Styles */
.glass-panel {
  background: rgba(15, 23, 42, 0.5);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(139, 92, 246, 0.1);
  border-radius: 24px;
  padding: 32px;
  margin-bottom: 32px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.03);
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 20px;
  font-weight: 700;
  color: #f8fafc;
}

.section-icon {
  color: #a78bfa;
  font-size: 22px;
  filter: drop-shadow(0 0 8px rgba(167, 139, 250, 0.5));
}

/* Meta Inputs Styles */
.meta-inputs {
  display: flex;
  gap: 24px;
  margin-bottom: 20px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.meta-item:first-child {
  flex: 1;
}

.meta-label {
  font-size: 14px;
  font-weight: 600;
  color: #a78bfa;
  white-space: nowrap;
}

.meta-input :deep(.el-input__wrapper) {
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(139, 92, 246, 0.15);
  border-radius: 10px;
  box-shadow: none;
}

.meta-input :deep(.el-input__wrapper:focus-within) {
  border-color: var(--primary-color);
}

.meta-input :deep(.el-input__inner) {
  color: #e2e8f0;
}

.meta-input.chapter-num {
  width: 80px;
}

.meta-input.process-num {
  width: 120px;
}

.process-num :deep(.el-input-number) {
  width: 100%;
}

.process-num :deep(.el-input__wrapper) {
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(139, 92, 246, 0.15);
  box-shadow: none;
}

/* Chapter Input Styles */
.input-wrapper {
  position: relative;
  margin-bottom: 20px;
}

.chapter-input :deep(.el-textarea__inner) {
  background: linear-gradient(135deg, rgba(15, 23, 42, 0.6), rgba(30, 41, 59, 0.4));
  border: 1px solid rgba(139, 92, 246, 0.15);
  color: #e2e8f0;
  font-size: 16px;
  line-height: 1.8;
  padding: 20px;
  border-radius: 16px;
  transition: all 0.3s ease;
  font-family: inherit;
  box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.3);
}

.chapter-input :deep(.el-textarea__inner:focus) {
  border-color: var(--primary-color);
  background: rgba(15, 23, 42, 0.6);
  box-shadow: 0 0 0 2px rgba(139, 92, 246, 0.2), inset 0 2px 4px rgba(0, 0, 0, 0.2);
}

.chapter-actions {
  display: flex;
  justify-content: flex-end;
}

.generate-btn {
  padding: 12px 36px;
  font-size: 16px;
  background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%);
  border: none;
  box-shadow: 0 4px 15px rgba(139, 92, 246, 0.3);
  transition: all 0.3s ease;
}

.generate-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(139, 92, 246, 0.4);
}

.add-btn {
  background: rgba(139, 92, 246, 0.15);
  border: 1px solid rgba(139, 92, 246, 0.3);
  color: #c4b5fd;
}

.add-btn:hover {
  background: rgba(139, 92, 246, 0.25);
  border-color: rgba(139, 92, 246, 0.5);
  color: #fff;
}

/* Storyboard List Styles */
.storyboard-list {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 0;
}

.empty-tip {
  color: #64748b;
  margin-top: -20px;
  font-size: 15px;
}

/* Element Plus Overrides */
.el-button--primary {
  --el-button-bg-color: var(--primary-color);
  --el-button-border-color: var(--primary-color);
  --el-button-hover-bg-color: #7c3aed;
  --el-button-hover-border-color: #7c3aed;
}

.el-button--success {
  --el-button-bg-color: #06b6d4;
  --el-button-border-color: #06b6d4;
  --el-button-hover-bg-color: #0891b2;
  --el-button-hover-border-color: #0891b2;
}

/* Animations */
.list-enter-active,
.list-leave-active {
  transition: all 0.5s ease;
}

.list-enter-from,
.list-leave-to {
  opacity: 0;
  transform: translateY(30px);
}
</style>
