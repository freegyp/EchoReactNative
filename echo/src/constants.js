import { 
    MessageCircle, Heart, UserCircle, Plus, Send, ArrowLeft, ArrowRight,
    MoreHorizontal, Lock, ChevronRight, Camera, Coffee, Sun, Calendar, X, Check,
    Mail, Phone, CheckCircle, MessageSquare, Linkedin
} from 'lucide-react-native';

export const StageName = 'dev';

export const THEME = {
    colors: {
        bg_contrast: "#ff9f89",    
        bg_paper: "#fff9f2",        
        bg_card: "#ffffff",         
        bg_warm: "#ffeadd",         
        bg_disabled: "#f5f5f4",  
        
        border: '#f0dcd3',         // 极淡的粉棕色
        divider: '#f5e6e0',
        
        text_primary: '#5c4033',   // 深暖棕色
        text_secondary: '#9c8980', // 浅暖灰
        text_inverse: '#ffffff',   // 反白文字
        text_disabled: '#a8a29e',  // 禁用文字
        
        accent: '#ff7e67',         // 西柚红
        accent_bg: "#ff7e67",
        
        // Platform Colors
        whatsapp: '#10b981',       // Emerald 500
        whatsapp_bg: '#ecfdf5',
        wechat: '#16a34a',         // Green 600
        wechat_bg: '#f0fdf4',
        instagram: '#ec4899',      // Pink 500
        instagram_bg: '#fdf2f8',
        phone: '#3b82f6',          // Blue 500
        phone_bg: '#eff6ff',
        email: '#6366f1',          // Indigo 500
        email_bg: '#eef2ff',
        linkedin: '#0a66c2',       // 👈 新增领英蓝
        linkedin_bg: '#eff6ff',    // 👈 搭配浅蓝底色
    }
};

export const LINK_PLATFORM_THEME = {
    WhatsApp: {
        icon: MessageCircle, color: THEME.colors.whatsapp, bg: THEME.colors.whatsapp_bg,
    },
    WeChat: {
        icon: MessageSquare, color: THEME.colors.wechat, bg: THEME.colors.wechat_bg,
    },
    Instagram: {
        icon: Camera, color: THEME.colors.instagram, bg: THEME.colors.instagram_bg,
    },
    Phone: {
        icon: Phone, color: THEME.colors.phone, bg: THEME.colors.phone_bg,
    },
    Email: {
        icon: Mail, color: THEME.colors.email, bg: THEME.colors.email_bg,
    },
    LinkedIn: {                     // 👈 注册 LinkedIn 平台
        icon: Linkedin, color: THEME.colors.linkedin, bg: THEME.colors.linkedin_bg,
    },
}