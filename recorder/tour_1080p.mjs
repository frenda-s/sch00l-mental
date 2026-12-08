import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const FRAMES_DIR = '/home/frenda/Documents/KHKT/school-mental-health/recorder/frames';
if (!fs.existsSync(FRAMES_DIR)) {
  fs.mkdirSync(FRAMES_DIR, { recursive: true });
}

let frameIndex = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const FPS = 25;

async function captureScene(page, durationSeconds, fps = FPS, titleOverlay = '') {
  const totalFrames = Math.max(1, Math.round(durationSeconds * fps));
  const interval = 1000 / fps;
  
  if (titleOverlay !== undefined) {
    await page.evaluate((text) => {
      let badge = document.getElementById('demo-banner-overlay');
      if (!badge) {
        badge = document.createElement('div');
        badge.id = 'demo-banner-overlay';
        badge.style.position = 'fixed';
        badge.style.top = '24px';
        badge.style.right = '32px';
        badge.style.zIndex = '9999999';
        badge.style.backgroundColor = 'rgba(15, 23, 42, 0.92)';
        badge.style.color = '#38bdf8';
        badge.style.padding = '12px 24px';
        badge.style.borderRadius = '14px';
        badge.style.fontFamily = 'system-ui, -apple-system, sans-serif';
        badge.style.fontSize = '18px';
        badge.style.fontWeight = '700';
        badge.style.letterSpacing = '0.3px';
        badge.style.boxShadow = '0 12px 30px -5px rgba(0, 0, 0, 0.45), 0 0 0 1.5px rgba(56, 189, 248, 0.35)';
        badge.style.backdropFilter = 'blur(10px)';
        badge.style.pointerEvents = 'none';
        badge.style.transition = 'all 0.25s ease';
        document.body.appendChild(badge);
      }
      badge.innerHTML = text;
    }, titleOverlay);
  }

  for (let i = 0; i < totalFrames; i++) {
    const filename = path.join(FRAMES_DIR, `frame_${String(frameIndex++).padStart(6, '0')}.jpg`);
    await page.screenshot({ path: filename, type: 'jpeg', quality: 92 });
    await sleep(interval);
  }
}

async function smoothScroll(page, targetY, durationSec, fps = FPS, titleOverlay = '') {
  const totalFrames = Math.max(1, Math.round(durationSec * fps));
  const currentY = await page.evaluate(() => window.scrollY);
  const delta = (targetY - currentY) / totalFrames;

  for (let i = 1; i <= totalFrames; i++) {
    const nextY = currentY + delta * i;
    await page.evaluate((y) => window.scrollTo(0, y), nextY);
    await captureScene(page, 1 / fps, fps, titleOverlay);
  }
}

async function runTour() {
  console.log(`🚀 Bắt đầu kịch bản quay màn hình Full HD 1080p @ ${FPS} FPS...`);
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/chromium',
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--window-size=1920,1080',
      '--disable-notifications',
      '--force-device-scale-factor=1'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });

  const BASE_URL = 'https://school-mental-health.frenda.workers.dev';

  try {
    // ==========================================
    // 1. TRANG CHỦ
    // ==========================================
    console.log('👉 [1/7] Trang chủ...');
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle2' });
    await captureScene(page, 2.5, FPS, '📌 TRANG CHỦ | Hệ thống Sàng lọc & Tư vấn Tâm lý Học đường');
    await smoothScroll(page, 650, 2.5, FPS, '📌 TRANG CHỦ | 8 chủ đề đánh giá chuẩn khoa học');
    await captureScene(page, 1.8, FPS, '📌 TRANG CHỦ | Hỗ trợ ẩn danh 100% & Hotline khẩn cấp');
    await smoothScroll(page, 0, 1.8, FPS, '📌 TRANG CHỦ | Giao diện thân thiện dành cho học sinh THPT');

    // ==========================================
    // 2. SÀNG LỌC TÂM LÝ
    // ==========================================
    console.log('👉 [2/7] Sàng lọc tâm lý...');
    await page.goto(`${BASE_URL}/screening`, { waitUntil: 'networkidle2' });
    await captureScene(page, 2.2, FPS, '🧠 SÀNG LỌC TÂM LÝ | Đánh giá 8 nhóm chủ đề tâm lý');

    // Tương tác tích chọn trắc nghiệm Likert
    console.log('  -> Tương tác chọn câu trả lời khảo sát...');
    const radioInputs = await page.$$('input[type="radio"]');
    for (let i = 0; i < Math.min(radioInputs.length, 12); i += 2) {
      try {
        await radioInputs[i].click();
        await sleep(150);
      } catch (e) {}
    }
    await smoothScroll(page, 700, 2.5, FPS, '🧠 SÀNG LỌC TÂM LÝ | Thang đo Likert 4 mức độ trực quan');
    await captureScene(page, 2.2, FPS, '🧠 SÀNG LỌC TÂM LÝ | Tự động tính điểm & cảnh báo thông minh');

    // ==========================================
    // 3. GỬI HÒM THƯ TÂM SỰ
    // ==========================================
    console.log('👉 [3/7] Gửi tâm sự ẩn danh...');
    await page.goto(`${BASE_URL}/letter`, { waitUntil: 'networkidle2' });
    await captureScene(page, 2.2, FPS, '✉️ HÒM THƯ TÂM SỰ | Không cần tài khoản - Ẩn danh tuyệt đối');
    
    // Gõ nội dung thư học sinh thực tế
    const aliasInput = await page.$('input[placeholder*="Biệt danh"], input[placeholder*="tên"], input[type="text"]');
    if (aliasInput) {
      await aliasInput.type('Học sinh lớp 12', { delay: 35 });
    }
    const titleInput = await page.$('input[placeholder*="Tiêu đề"], input[placeholder*="tiêu đề"]');
    if (titleInput) {
      await titleInput.type('Áp lực thi tốt nghiệp và kỳ vọng từ gia đình', { delay: 30 });
    }
    const contentTextarea = await page.$('textarea');
    if (contentTextarea) {
      await contentTextarea.type('Em cảm thấy rất hồi hộp và căng thẳng trước kỳ thi sắp tới, mong được thầy cô tư vấn giúp em phương pháp giải tỏa áp lực.', { delay: 20 });
    }
    await smoothScroll(page, 380, 2.0, FPS, '✉️ HÒM THƯ TÂM SỰ | Nhận mã tra cứu riêng an toàn TAMSU-XXXX');
    await captureScene(page, 2.5, FPS, '✉️ HÒM THƯ TÂM SỰ | Kết nối tin cậy với Phòng tư vấn tâm lý');

    // ==========================================
    // 4. TRA CỨU HÒM THƯ (DÙNG MÃ THẬT TAMSU-DMFG ĐÃ ĐƯỢC HỒI ÂM)
    // ==========================================
    console.log('👉 [4/7] Tra cứu thư thực tế có phản hồi...');
    await page.goto(`${BASE_URL}/track`, { waitUntil: 'networkidle2' });
    await captureScene(page, 2.2, FPS, '🔍 TRA CỨU HÒM THƯ | Tra cứu kết quả phản hồi bằng mã định danh');
    
    const codeInput = await page.$('input[placeholder*="TAMSU"], input[type="text"]');
    if (codeInput) {
      await codeInput.type('TAMSU-DMFG', { delay: 70 });
      await captureScene(page, 1.2, FPS, '🔍 TRA CỨU HÒM THƯ | Nhập mã hợp lệ: TAMSU-DMFG');
      const submitBtn = await page.$('button[type="submit"], form button');
      if (submitBtn) {
        await submitBtn.click();
        await sleep(2000);
      }
    }
    await captureScene(page, 2.5, FPS, '🔍 TRA CỨU HÒM THƯ | Trạng thái: ĐÃ CÓ PHẢN HỒI');
    await smoothScroll(page, 480, 2.5, FPS, '🔍 TRA CỨU HÒM THƯ | Thư học sinh & Lời hồi âm từ Ban Tư Vấn');
    await captureScene(page, 3.5, FPS, '🔍 TRA CỨU HÒM THƯ | Hồi âm đầy đủ, ân cần từ thầy cô tư vấn');

    // ==========================================
    // 5. ĐẶT LỊCH HẸN TƯ VẤN
    // ==========================================
    console.log('👉 [5/7] Đặt lịch hẹn tư vấn...');
    await page.goto(`${BASE_URL}/booking`, { waitUntil: 'networkidle2' });
    await captureScene(page, 2.2, FPS, '📅 ĐẶT LỊCH HẸN | Tham vấn trực tiếp tại trường hoặc qua Google Meet');
    
    const bAlias = await page.$('input[placeholder*="tên"], input[placeholder*="danh"]');
    if (bAlias) await bAlias.type('Bạn học sinh 11B', { delay: 35 });
    await smoothScroll(page, 500, 2.2, FPS, '📅 ĐẶT LỊCH HẸN | Linh hoạt chọn ngày giờ & hình thức gặp');
    await captureScene(page, 2.2, FPS, '📅 ĐẶT LỊCH HẸN | Đăng ký nhanh chóng, bảo mật thông tin');

    // ==========================================
    // 6. THƯ VIỆN TÀI LIỆU & BÀI VIẾT
    // ==========================================
    console.log('👉 [6/7] Thư viện tài liệu cẩm nang...');
    await page.goto(`${BASE_URL}/resources`, { waitUntil: 'networkidle2' });
    await captureScene(page, 2.2, FPS, '📚 CẨM NANG TÂM LÝ | Kho bài viết khoa học hỗ trợ học sinh');
    await smoothScroll(page, 600, 2.2, FPS, '📚 CẨM NANG TÂM LÝ | Các chủ đề: Căng thẳng, giấc ngủ, học tập');
    
    // Vào chi tiết bài viết
    const articleLink = await page.$('a[href*="/resources/"]');
    if (articleLink) {
      await articleLink.click();
      await page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {});
      await sleep(1000);
      await captureScene(page, 2.2, FPS, '📖 NỘI DUNG BÀI VIẾT | Hướng dẫn vượt qua áp lực học tập');
      await smoothScroll(page, 650, 2.5, FPS, '📖 NỘI DUNG BÀI VIẾT | Kỹ thuật hít thở & cân bằng cảm xúc');
    }

    // ==========================================
    // 7. CỔNG CHUYÊN MÔN DÀNH CHO TƯ VẤN VIÊN (DASHBOARD)
    // ==========================================
    console.log('👉 [7/7] Cổng chuyên môn Dashboard...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await captureScene(page, 1.8, FPS, '🔐 ĐĂNG NHẬP | Cổng dành cho Chuyên gia tư vấn & Quản trị');
    
    await page.type('input[autocomplete="username"], input[type="text"]', 'counselor', { delay: 40 });
    await page.type('input[type="password"]', 'Counselor@2026', { delay: 40 });
    const loginBtn = await page.$('button[type="submit"]');
    if (loginBtn) {
      await loginBtn.click();
      await sleep(2500);
    }
    
    // Dashboard Tổng quan
    await captureScene(page, 3.0, FPS, '📊 DASHBOARD CHUYÊN MÔN | Thống kê số ca, tỷ lệ xử lý thư');
    await smoothScroll(page, 550, 2.5, FPS, '📊 DASHBOARD CHUYÊN MÔN | Biểu đồ cảnh báo nguy cơ & chỉ số sức khỏe');

    // Tab Quản lý hòm thư
    console.log('  -> Tab Quản lý thư...');
    await page.goto(`${BASE_URL}/dashboard/letters`, { waitUntil: 'networkidle2' });
    await captureScene(page, 3.0, FPS, '📬 QUẢN LÝ THƯ TÂM SỰ | Danh sách thư học sinh & Hồi âm trực tiếp');
    await smoothScroll(page, 500, 2.5, FPS, '📬 QUẢN LÝ THƯ TÂM SỰ | Phân loại trạng thái: Đang chờ, Đã phản hồi');

    // Tab Quản lý Lịch hẹn
    console.log('  -> Tab Quản lý lịch hẹn...');
    await page.goto(`${BASE_URL}/dashboard/appointments`, { waitUntil: 'networkidle2' });
    await captureScene(page, 3.0, FPS, '🗓️ QUẢN LÝ LỊCH HẸN | Lịch tham vấn học sinh đăng ký');
    await smoothScroll(page, 450, 2.2, FPS, '🗓️ QUẢN LÝ LỊCH HẸN | Tiếp nhận, xác nhận & chuẩn bị phòng tham vấn');

    // Tab Cảnh báo nguy cơ cao
    console.log('  -> Tab Cảnh báo rủi ro...');
    await page.goto(`${BASE_URL}/dashboard/alerts`, { waitUntil: 'networkidle2' });
    await captureScene(page, 3.0, FPS, '🚨 CẢNH BÁO NGUY CƠ CAO | Bộ lọc thông minh phát hiện ca rủi ro');
    await smoothScroll(page, 450, 2.2, FPS, '🚨 CẢNH BÁO NGUY CƠ CAO | Hỗ trợ can thiệp kịp thời bảo vệ học sinh');

    console.log('✅ Kịch bản hoàn tất thành công!');
  } catch (err) {
    console.error('❌ Lỗi:', err);
  } finally {
    await browser.close();
  }
}

runTour();
