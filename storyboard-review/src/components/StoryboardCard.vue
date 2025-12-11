<template>
  <div class="storyboard-card">
    <div class="card-glow"></div>
    <div class="card-header">
      <div class="header-left">
        <span class="card-number">NO.{{ String(data.number).padStart(2, '0') }}</span>
        <div class="divider"></div>
        <el-tag 
          :type="data.status === 'confirmed' ? 'success' : 'info'" 
          size="small"
          effect="dark"
          class="status-tag"
        >
          {{ data.status === 'confirmed' ? '已确认' : '待审核' }}
        </el-tag>
      </div>
      <div class="header-right">
        <el-tooltip content="删除分镜" placement="top">
          <el-button @click="$emit('delete', data.id)" type="danger" circle size="small" class="icon-btn delete-btn">
            <el-icon><Delete /></el-icon>
          </el-button>
        </el-tooltip>
      </div>
    </div>
    
    <div class="card-body">
      <!-- 左侧信息栏 -->
      <div class="info-panel">
        <div class="info-group">
          <div class="info-item">
            <div class="info-label">
              <el-icon><User /></el-icon>
              <span>人物描述</span>
            </div>
            <el-input
              v-model="localData.character"
              type="textarea"
              :rows="2"
              placeholder="描述画面中的人物形象..."
              @change="handleUpdate"
              class="glass-input"
              resize="none"
            />
          </div>
          
          <div class="info-item">
            <div class="info-label">
              <el-icon><Place /></el-icon>
              <span>场景描述</span>
            </div>
            <el-input
              v-model="localData.scene"
              type="textarea"
              :rows="2"
              placeholder="描述环境、光影、氛围..."
              @change="handleUpdate"
              class="glass-input"
              resize="none"
            />
          </div>
          
        <div class="info-item">
            <div class="info-label">
              <el-icon><Microphone /></el-icon>
              <span>旁白配音</span>
            </div>
            <el-input
              v-model="localData.voice"
              type="textarea"
              :rows="2"
              placeholder="输入旁白文案..."
              @change="handleUpdate"
              class="glass-input"
              resize="none"
            />
            <el-button
              size="small"
              text
              type="primary"
              class="voice-btn"
              @click="emit('generateVoice', props.data.id)"
            >
              生成配音
            </el-button>
          </div>
        </div>
        
        <!-- 音频播放 -->
        <div class="audio-section glass-box" v-if="data.mp3_url">
<div class="audio-info">
            <el-icon><Headset /></el-icon>
            <span>配音预览</span>
            <el-button 
              v-if="data.mp3_url"
              size="small" 
              text 
              type="primary" 
              class="audio-play-btn" 
              @click="playAudio"
            >
              播放
            </el-button>
          </div>
          <audio ref="audioRef" :src="data.mp3_url" controls class="audio-player"></audio>
        </div>
      </div>
      
      <!-- 图片区域 -->
      <div class="media-panel">
        <div class="media-header">
          <span class="media-title">分镜画面</span>
          <div class="media-tools">
            <el-button size="small" text bg @click="regenerate('image')" :loading="loading.image">
              <el-icon class="rotate-icon"><Refresh /></el-icon>
              重绘
            </el-button>
            <el-upload
              :show-file-list="false"
              :before-upload="(file) => handleUpload(file, 'image')"
              accept="image/*"
              class="upload-trigger"
            >
              <el-button size="small" text bg>
                <el-icon><Upload /></el-icon>
              </el-button>
            </el-upload>
          </div>
        </div>
        <div class="media-frame" :class="{ 'has-content': data.img_url }">
          <img 
            v-if="data.img_url" 
            :src="data.img_url" 
            alt="分镜图片"
            @click="previewImage"
            loading="lazy"
          />
          <div v-else class="media-placeholder">
            <div class="placeholder-icon">
              <el-icon :size="32"><Picture /></el-icon>
            </div>
            <span>等待生成</span>
          </div>
          <div class="media-overlay" v-if="data.img_url">
            <el-icon><ZoomIn /></el-icon>
            <span>查看大图</span>
          </div>
        </div>
      </div>
      
      <!-- 视频区域 -->
      <div class="media-panel">
        <div class="media-header">
          <span class="media-title">动态预览</span>
          <div class="media-tools">
            <el-button size="small" text bg @click="regenerate('video')" :loading="loading.video">
              <el-icon class="rotate-icon"><Refresh /></el-icon>
              重生成
            </el-button>
            <el-upload
              :show-file-list="false"
              :before-upload="(file) => handleUpload(file, 'video')"
              accept="video/*"
              class="upload-trigger"
            >
              <el-button size="small" text bg>
                <el-icon><Upload /></el-icon>
              </el-button>
            </el-upload>
          </div>
        </div>
        <div class="media-frame" :class="{ 'has-content': data.video_url }">
          <video 
            v-if="data.video_url" 
            :src="data.video_url" 
            controls
          ></video>
          <div v-else class="media-placeholder">
            <div class="placeholder-icon">
              <el-icon :size="32"><VideoCamera /></el-icon>
            </div>
            <span>等待生成</span>
          </div>
        </div>
      </div>
    </div>
    
    <div class="card-footer" :class="{ 'is-confirmed': data.status === 'confirmed' }">
      <div class="footer-left">
        <span class="status-text" v-if="data.status === 'confirmed'">
          <el-icon><CircleCheckFilled /></el-icon>
          已确认无误
        </span>
      </div>
      <el-button 
        :type="data.status === 'confirmed' ? 'success' : 'primary'" 
        class="confirm-btn"
        @click="confirmCard"
        :disabled="data.status === 'confirmed'"
        round
      >
        <el-icon v-if="data.status === 'confirmed'"><Check /></el-icon>
        <span>{{ data.status === 'confirmed' ? '已完成' : '确认该分镜' }}</span>
      </el-button>
    </div>
  </div>
</template>

<script setup>
import { reactive, watch, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { 
  User, Place, Microphone, Picture, VideoCamera, 
  Refresh, Upload, Delete, Check 
} from '@element-plus/icons-vue'

const props = defineProps({
  data: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['update', 'delete', 'regenerate', 'confirm', 'generateVoice'])

const localData = reactive({
  character: props.data.character || '',
  scene: props.data.scene || '',
  voice: props.data.voice || ''
})

const audioRef = ref(null)

const loading = reactive({
  image: false,
  video: false
})

watch(() => props.data, (newVal) => {
  localData.character = newVal.character || ''
  localData.scene = newVal.scene || ''
  localData.voice = newVal.voice || ''
}, { deep: true })

const handleUpdate = () => {
  emit('update', { 
    id: props.data.id, 
    ...localData 
  })
}

const regenerate = async (type) => {
  loading[type] = true
  emit('regenerate', { id: props.data.id, type })
  
  // 模拟生成延迟
  setTimeout(() => {
    loading[type] = false
    ElMessage.success(`${type === 'image' ? '图片' : '视频'}重新生成成功`)
  }, 2000)
}

const handleUpload = (file, type) => {
  const url = URL.createObjectURL(file)
  emit('update', {
    id: props.data.id,
    [type === 'image' ? 'img_url' : 'video_url']: url
  })
  ElMessage.success('上传成功')
  return false
}

const previewImage = () => {
  window.open(props.data.img_url, '_blank')
}

const playAudio = () => {
  if (audioRef.value) {
    try {
      audioRef.value.currentTime = 0
      audioRef.value.play()
    } catch (e) {
      ElMessage.error('无法播放音频')
    }
  }
}

const confirmCard = () => {
  emit('confirm', props.data.id)
  ElMessage.success('已确认该分镜')
}
</script>

<style scoped>
.storyboard-card {
  position: relative;
  background: rgba(15, 23, 42, 0.6);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(139, 92, 246, 0.1);
  border-radius: 20px;
  overflow: hidden;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.03);
}

.storyboard-card:hover {
  transform: translateY(-4px);
  border-color: rgba(139, 92, 246, 0.3);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2), 0 0 20px rgba(139, 92, 246, 0.1);
}

.card-glow {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 4px;
  background: linear-gradient(90deg, #8b5cf6, #06b6d4, #f472b6);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.storyboard-card:hover .card-glow {
  opacity: 1;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.08) 0%, rgba(6, 182, 212, 0.05) 100%);
  border-bottom: 1px solid rgba(139, 92, 246, 0.1);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.card-number {
  font-family: 'Inter', sans-serif;
  font-size: 16px;
  font-weight: 700;
  color: #e2e8f0;
  letter-spacing: 0.5px;
}

.divider {
  width: 1px;
  height: 14px;
  background: rgba(255, 255, 255, 0.15);
}

.status-tag {
  border: none !important;
  font-weight: 600;
}

.icon-btn {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #94a3b8;
  transition: all 0.2s;
}

.icon-btn:hover {
  color: #f87171;
  border-color: #f87171;
  background: rgba(248, 113, 113, 0.1);
}

.card-body {
  display: grid;
  grid-template-columns: 280px 1fr 1fr;
  gap: 24px;
  padding: 24px;
}

/* Info Panel Styles */
.info-panel {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.info-group {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.info-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #a78bfa;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.glass-input :deep(.el-textarea__inner) {
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid transparent;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 14px;
  color: #e2e8f0;
  transition: all 0.3s;
}

.glass-input :deep(.el-textarea__inner:focus) {
  background: rgba(0, 0, 0, 0.4);
  border-bottom-color: #8b5cf6;
  box-shadow: none;
}

.glass-box {
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 12px;
  padding: 12px;
}

.audio-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.audio-info {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #94a3b8;
}

.audio-play-btn {
  margin-left: auto;
  padding: 0 6px;
}

.audio-player {
  width: 100%;
  height: 32px;
  filter: invert(0.9) hue-rotate(180deg);
  opacity: 0.8;
}

/* Media Styles */
.media-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.media-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.media-title {
  font-size: 14px;
  font-weight: 600;
  color: #cbd5e1;
}

.media-tools {
  display: flex;
  gap: 4px;
}

.upload-trigger {
  display: inline-block;
}

.rotate-icon {
  transition: transform 0.5s ease;
}

.media-tools .el-button:hover .rotate-icon {
  transform: rotate(180deg);
}

.media-frame {
  flex: 1;
  min-height: 220px;
  background: linear-gradient(145deg, rgba(0, 0, 0, 0.4), rgba(15, 23, 42, 0.3));
  border: 1px dashed rgba(139, 92, 246, 0.2);
  border-radius: 16px;
  overflow: hidden;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
}

.media-frame.has-content {
  border-style: solid;
  border-color: rgba(255, 255, 255, 0.05);
  background: #000;
}

.media-frame:hover.has-content {
  border-color: rgba(255, 255, 255, 0.2);
}

.media-frame img,
.media-frame video {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.media-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  color: #475569;
}

.placeholder-icon {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(139, 92, 246, 0.1), rgba(6, 182, 212, 0.1));
  border: 1px solid rgba(139, 92, 246, 0.15);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #a78bfa;
}

.media-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: #fff;
  opacity: 0;
  transition: opacity 0.2s;
  cursor: pointer;
  backdrop-filter: blur(2px);
}

.media-frame:hover .media-overlay {
  opacity: 1;
}

/* Footer Styles */
.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  background: linear-gradient(135deg, rgba(0, 0, 0, 0.2) 0%, rgba(139, 92, 246, 0.03) 100%);
  border-top: 1px solid rgba(139, 92, 246, 0.08);
  transition: background 0.3s;
}

.card-footer.is-confirmed {
  background: rgba(6, 182, 212, 0.1);
  border-top-color: rgba(6, 182, 212, 0.2);
}

.status-text {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #06b6d4;
  font-weight: 600;
  font-size: 14px;
}

.voice-btn {
  align-self: flex-end;
  margin-top: 4px;
  padding: 0 6px;
}

.confirm-btn:not(:disabled):hover {
  transform: scale(1.05);
  box-shadow: 0 4px 12px rgba(139, 92, 246, 0.3);
}
</style>
