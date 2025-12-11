/**
 * 扣子(Coze) API 服务
 * 文档: https://www.coze.cn/docs/developer_guides/workflow_run
 */


const COZE_CONFIG = {
  // 扣子 API 基础地址（通过 Vite 代理）
  baseUrl: '/api/coze',
  
  // 你的 Access Token（从扣子平台 → 个人设置 → API密钥 获取）
  accessToken: 'pat_3TrREVtNM3bbV30R833YbGkTQ6qJYidHzef9up3HtcRWkOfz7fXvg5eVTT7yDBoh',
  
  
  // Bot ID（如果使用 Bot 对话模式）
  botId: '{{YOUR_BOT_ID}}',
}

// ==================== 工作流 ID 配置 ====================
// 每个功能对应一个独立的工作流，请填入对应的工作流 ID

const WORKFLOW_IDS = {
  // 拆分分镜工作流：将章节文本拆分为多个分镜
  splitStoryboards: '7582407096806195242',
  
  // 图片生成工作流：根据人物/场景描述生成图片
  generateImage: '{{WORKFLOW_ID_IMAGE}}',
  
  // 视频生成工作流：根据图片生成视频
  generateVideo: '{{WORKFLOW_ID_VIDEO}}',
  
  // 配音生成工作流：文本转语音
  generateVoice: '7582490126498332682',
}


/**
 * 通用工作流调用方法
 * @param {string} workflowId - 工作流 ID
 * @param {Object} params - 输入参数
 * @returns {Promise<Object>} - 工作流输出
 */
export async function runWorkflow(workflowId, params) {
  const requestBody = {
    workflow_id: workflowId,
    parameters: params,
  }
  console.log(`[扣子 API] 调用工作流: ${workflowId}`)
  console.log('[扣子 API] 请求参数:', JSON.stringify(requestBody, null, 2))
  
  const response = await fetch(`${COZE_CONFIG.baseUrl}/v1/workflow/run`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${COZE_CONFIG.accessToken}`,
    },
    body: JSON.stringify(requestBody),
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

  // data.data 可能是 JSON 字符串，需要解析
  let result = data.data
  if (typeof result === 'string') {
    try {
      result = JSON.parse(result)
    } catch (e) {
      console.error('[扣子 API] 解析数据失败:', e)
    }
  }
  
  return result
}

/**
 * AI 拆分分镜
 * 
 * 工作流输入：
 *   - chapter: 章节号
 *   - input: 章节文本
 *   - novel_name: 小说名
 * 
 * 工作流输出格式：
 *   {
 *     "output": [ ...分镜数组... ],
 *     "number": 17
 *   }
 * 
 * @param {Object} params - 输入参数
 * @param {string} params.chapter - 章节号
 * @param {string} params.input - 章节文本
 * @param {string} params.novelName - 小说名
 * @returns {Promise<{storyboards: Array, number: number|null}>}
 */
export async function splitStoryboards({ chapter, input, novelName, processCount = 20 }) {
  const result = await runWorkflow(WORKFLOW_IDS.splitStoryboards, {
    chapter: String(chapter || '1'),
    input: String(input || ''),
    novel_name: String(novelName || ''),
    process: parseInt(processCount, 10) || 20,
  })

  // result 形如 { output: [...], number: 17 }
  let storyboards = result.storyboards || result.output || result

  if (typeof storyboards === 'string') {
    try {
      storyboards = JSON.parse(storyboards)
    } catch (e) {
      console.error('解析分镜数据失败:', e)
      throw new Error('分镜数据格式错误')
    }
  }

  return {
    storyboards: Array.isArray(storyboards) ? storyboards : [],
    // number 可能是 int 或 string，这里统一转成数字
    number: result && result.number != null ? Number(result.number) : null,
  }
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
 * 生成整章配音
 * 
 * 工作流输入：
 *   - input: Integer 类型，用于指定本次分镜/配音批次编号（例如 17）
 * 
 * 工作流输出：
 *   {
 *     "voice": "[ {...}, {...} ]",   // 或已解析的数组
 *     "mp3_url": "[ "url1", "url2" ]" // 或已解析的数组
 *   }
 * 
 * @param {number} batchNumber - 分镜批次编号（number 输出变量）
 * @returns {Promise<{voices: any, urls: any}>}
 */
export async function generateVoice(batchNumber) {
  const result = await runWorkflow(WORKFLOW_IDS.generateVoice, {
    // 对应配音工作流开始节点中的 int 类型 input 变量
    input: Number(batchNumber) || 1,
  })

  let voices = result.voice || result.voices
  // mp3 链接可能在 mp3_url / audio_url / urls / url / output 字段里
  let urls = result.mp3_url || result.audio_url || result.urls || result.url || result.output

  if (typeof voices === 'string') {
    try {
      voices = JSON.parse(voices)
    } catch (e) {
      console.error('解析 voice 字段失败:', e)
    }
  }

  if (typeof urls === 'string') {
    try {
      urls = JSON.parse(urls)
    } catch (e) {
      // 如果不是 JSON 数组，就保留原始字符串（可能是单个 URL）
    }
  }

  return { voices, urls }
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
