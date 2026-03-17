// Simple numeric OTP generator
const generateOTP = (length = 4) => {
  let otp = '';
  for (let i = 0; i < length; i++) {
    otp += Math.floor(Math.random() * 10);
  }
  return otp;
};

// Mock SMS Sender
const sendOTP = async (mobile, otp) => {
  // In production, integration with SMS gateway (Twilio, msg91, Fast2SMS) goes here
  console.log(`[SMS MOCK] Sending OTP ${otp} to ${mobile}`);
  return true;
};

module.exports = { generateOTP, sendOTP };
