/**
 * 扣子(Coze) API 服务
 * 文档: https://www.coze.cn/docs/developer_guides/workflow_run
 */


const COZE_CONFIG = {
  // 扣子 API 基础地址
  baseUrl: 'https://api.coze.cn',
  
  // 你的 Access Token（从扣子平台 → 个人设置 → API密钥 获取）
  accessToken: '{{YOUR_COZE_ACCESS_TOKEN}}',
  
  // Bot ID（如果使用 Bot 对话模式）
  botId: '{{YOUR_BOT_ID}}',
}

// ==================== 工作流 ID 配置 ====================
// 每个功能对应一个独立的工作流，请填入对应的工作流 ID

const WORKFLOW_IDS = {
  // 拆分分镜工作流：将章节文本拆分为多个分镜
  splitStoryboards: '{{WORKFLOW_ID_SPLIT}}',
  
  // 图片生成工作流：根据人物/场景描述生成图片
  generateImage: '{{WORKFLOW_ID_IMAGE}}',
  
  // 视频生成工作流：根据图片生成视频
  generateVideo: '{{WORKFLOW_ID_VIDEO}}',
  
  // 配音生成工作流：文本转语音
  generateVoice: '{{WORKFLOW_ID_VOICE}}',
}


/**
 * 通用工作流调用方法
 * @param {string} workflowId - 工作流 ID
 * @param {Object} params - 输入参数
 * @returns {Promise<Object>} - 工作流输出
 */
export async function runWorkflow(workflowId, params) {
  console.log(`[扣子 API] 调用工作流: ${workflowId}`, params)
  
  const response = await fetch(`${COZE_CONFIG.baseUrl}/v1/workflow/run`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${COZE_CONFIG.accessToken}`,
    },
    body: JSON.stringify({
      workflow_id: workflowId,
      parameters: params,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    console.error('[扣子 API] 请求失败:', response.status, errorText)
    throw new Error(`Coze API Error: ${response.status}`)
  }

  const data = await response.json()
  console.log('[扣子 API] 响应:', data)
  
  if (data.code !== 0) {
    throw new Error(data.msg || '工作流执行失败')
  }

  return data.data
}

/**
 * AI 拆分分镜
 * 
 * 工作流输入：
 *   - chapter_text: 章节文本
 * 
 * 工作流输出格式：
 *   {
 *     "storyboards": [
 *       { "number": 1, "character": "...", "scene": "...", "voice": "..." }
 *     ]
 *   }
 * 
 * @param {string} chapterText - 章节文本
 * @returns {Promise<Array>} - 分镜列表
 */
export async function splitStoryboards(chapterText) {
  const result = await runWorkflow(WORKFLOW_IDS.splitStoryboards, {
    chapter_text: chapterText,
  })

  // 根据你的工作流输出格式解析
  // 如果返回的是字符串，需要 JSON.parse
  let storyboards = result.storyboards || result.output || result
  
  if (typeof storyboards === 'string') {
    try {
      storyboards = JSON.parse(storyboards)
    } catch (e) {
      console.error('解析分镜数据失败:', e)
      throw new Error('分镜数据格式错误')
    }
  }
  
  return Array.isArray(storyboards) ? storyboards : []
}

/**
 * 生成分镜图片
 * 
 * 工作流输入：
 *   - character: 人物描述
 *   - scene: 场景描述
 *   - style: 风格（可选）
 * 
 * 工作流输出：
 *   { "img_url": "https://..." }
 * 
 * @param {Object} params - 生成参数
 * @returns {Promise<string>} - 图片 URL
 */
export async function regenerateImage(params) {
  const result = await runWorkflow(WORKFLOW_IDS.generateImage, {
    character: params.character || '',
    scene: params.scene || '',
    style: params.style || 'realistic',
    // 可以添加更多参数，如画面比例、质量等
  })

  return result.img_url || result.image_url || result.url || ''
}

/**
 * 生成分镜视频
 * 
 * 工作流输入：
 *   - img_url: 原始图片 URL
 *   - voice: 旁白文本（用于配音）
 *   - duration: 视频时长（秒）
 * 
 * 工作流输出：
 *   { "video_url": "https://..." }
 * 
 * @param {Object} params - 生成参数
 * @returns {Promise<string>} - 视频 URL
 */
export async function regenerateVideo(params) {
  const result = await runWorkflow(WORKFLOW_IDS.generateVideo, {
    img_url: params.img_url || '',
    voice: params.voice || '',
    duration: params.duration || 5,
  })

  return result.video_url || result.url || ''
}

/**
 * 生成配音
 * 
 * 工作流输入：
 *   - text: 配音文本
 *   - voice_type: 音色类型
 * 
 * 工作流输出：
 *   { "mp3_url": "https://..." }
 * 
 * @param {string} text - 配音文本
 * @param {string} voiceType - 音色类型
 * @returns {Promise<string>} - 音频 URL
 */
export async function generateVoice(text, voiceType = 'female_gentle') {
  const result = await runWorkflow(WORKFLOW_IDS.generateVoice, {
    text: text,
    voice_type: voiceType,
  })

  return result.mp3_url || result.audio_url || result.url || ''
}

/**
 * 与 Coze Bot 对话（可选功能）
 * 可用于智能问答、内容优化等
 * 
 * @param {string} message - 用户消息
 * @returns {Promise<string>} - Bot 回复
 */
export async function chatWithBot(message) {
  const response = await fetch(`${COZE_CONFIG.baseUrl}/v3/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${COZE_CONFIG.accessToken}`,
    },
    body: JSON.stringify({
      bot_id: COZE_CONFIG.botId,
      user_id: 'user_' + Date.now(),
      stream: false,
      auto_save_history: false,
      additional_messages: [
        {
          role: 'user',
          content: message,
          content_type: 'text',
        },
      ],
    }),
  })

  const data = await response.json()
  return data.data?.messages?.[0]?.content || ''
}

export default {
  // 配置
  config: COZE_CONFIG,
  workflowIds: WORKFLOW_IDS,
  
  // 方法
  runWorkflow,
  splitStoryboards,
  regenerateImage,
  regenerateVideo,
  generateVoice,
  chatWithBot,
}
