const AIService = require('../services/aiService');

const chatWithAI = async (req, res) => {
    try {
        const { message, context } = req.body;

        if (!message) {
            return res.status(400).json({ success: false, error: 'Message is required' });
        }

        const aiResponse = await AIService.chat(message, context || {});

        return res.status(200).json({
            success: true,
            response: aiResponse,
            // Legacy fields for backward compatibility
            responseType: aiResponse.category === 'crop' ? 'diagnosis' : 'text',
            disease: aiResponse.category === 'crop' ? aiResponse.message : undefined,
            confidence: aiResponse.severity === 'critical' ? '95%' : aiResponse.severity === 'high' ? '85%' : '70%',
            cure: aiResponse.medicines?.length > 0 ? `${aiResponse.medicines[0].name} - ${aiResponse.medicines[0].dose}` : undefined,
            nextStep: aiResponse.recommendations?.[0] || undefined
        });

    } catch (error) {
        console.error('Chat Error:', error);
        res.status(500).json({ success: false, error: 'AI service unavailable' });
    }
};

module.exports = { chatWithAI };
