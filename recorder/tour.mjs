import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const FRAMES_DIR = '/home/frenda/Documents/KHKT/school-mental-health/recorder/frames';
if (!fs.existsSync(FRAMES_DIR)) {
  fs.mkdirSync(FRAMES_DIR, { recursive: true });
}

let frameIndex = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function captureScene(page, durationSeconds, fps = 10, titleOverlay = '') {
  const totalFrames = Math.round(durationSeconds * fps);
  const interval = 1000 / fps;
  
  if (titleOverlay) {
    await page.evaluate((text) => {
      let badge = document.getElementById('demo-banner-overlay');
      if (!badge) {
        badge = document.createElement('div');
        badge.id = 'demo-banner-overlay';
        badge.style.position = 'fixed';
        badge.style.top = '18px';
        badge.style.right = '24px';
        badge.style.zIndex = '999999';
        badge.style.backgroundColor = 'rgba(15, 23, 42, 0.9)';
        badge.style.color = '#38bdf8';
        badge.style.padding = '10px 18px';
        badge.style.borderRadius = '12px';
        badge.style.fontFamily = 'system-ui, -apple-system, sans-serif';
        badge.style.fontSize = '15px';
        badge.style.fontWeight = '700';
        badge.style.boxShadow = '0 10px 25px -5px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(56, 189, 248, 0.3)';
        badge.style.backdropFilter = 'blur(8px)';
        badge.style.transition = 'all 0.3s ease';
        badge.style.pointerEvents = 'none';
        document.body.appendChild(badge);
      }
      badge.innerHTML = text;
    }, titleOverlay);
  }

  for (let i = 0; i < totalFrames; i++) {
    const filename = path.join(FRAMES_DIR, `frame_${String(frameIndex++).padStart(6, '0')}.jpg`);
    await page.screenshot({ path: filename, type: 'jpeg', quality: 90 });
    await sleep(interval);
  }
}

async function smoothScroll(page, targetY, durationSec, fps = 10, titleOverlay = '') {
  const totalFrames = Math.round(durationSec * fps);
  const currentY = await page.evaluate(() => window.scrollY);
  const delta = (targetY - currentY) / totalFrames;

  for (let i = 1; i <= totalFrames; i++) {
    const nextY = currentY + delta * i;
    await page.evaluate((y) => window.scrollTo(0, y), nextY);
    await captureScene(page, 1 / fps, fps, titleOverlay);
  }
}

async function runTour() {
  console.log('🚀 Bắt đầu kịch bản quay màn hình tự động...');
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/chromium',
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--window-size=1440,900',
      '--disable-notifications'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  const BASE_URL = 'https://school-mental-health.frenda.workers.dev';

  try {
    // 1. TRANG CHỦ
    console.log('👉 [1/7] Trang chủ...');
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle2' });
    await captureScene(page, 2.5, 10, '📌 TRANG CHỦ | Giới thiệu nền tảng & 8 nhóm chủ đề');
    await smoothScroll(page, 550, 2.0, 10, '📌 TRANG CHỦ | 8 chủ đề sàng lọc & Tiêu chuẩn bảo mật');
    await captureScene(page, 1.5, 10, '📌 TRANG CHỦ | Nút bắt đầu & Hotline khẩn cấp');
    await smoothScroll(page, 0, 1.5, 10, '📌 TRANG CHỦ | Thanh điều hướng đầy đủ');

    // 2. SÀNG LỌC TÂM LÝ
    console.log('👉 [2/7] Sàng lọc tâm lý...');
    await page.goto(`${BASE_URL}/screening`, { waitUntil: 'networkidle2' });
    await captureScene(page, 2.0, 10, '🧠 SÀNG LỌC TÂM LÝ | 8 chủ đề & Thang đo Likert');

    // Tương tác trả lời nhanh câu hỏi để minh họa test data
    console.log('  -> Điền câu hỏi khảo sát demo...');
    const radioInputs = await page.$$('input[type="radio"]');
    if (radioInputs.length > 0) {
      for (let i = 0; i < Math.min(radioInputs.length, 6); i += 2) {
        try {
          await radioInputs[i].click();
          await sleep(200);
        } catch (e) {}
      }
    }
    await smoothScroll(page, 600, 2.0, 10, '🧠 SÀNG LỌC TÂM LÝ | Đang thực hiện bảng hỏi chuẩn khoa học');
    await captureScene(page, 2.0, 10, '🧠 SÀNG LỌC TÂM LÝ | Đánh giá ẩn danh hoàn toàn');

    // 3. GỬI TÂM SỰ ẨN DANH
    console.log('👉 [3/7] Gửi tâm sự ẩn danh...');
    await page.goto(`${BASE_URL}/letter`, { waitUntil: 'networkidle2' });
    await captureScene(page, 2.0, 10, '✉️ HÒM THƯ TÂM SỰ | Gửi thư ẩn danh - Không cần đăng nhập');
    
    // Gõ nội dung test data trực tiếp
    const aliasInput = await page.$('input[placeholder*="Biệt danh"], input[placeholder*="tên"], input[type="text"]');
    if (aliasInput) {
      await aliasInput.type('Học sinh 11A2', { delay: 40 });
    }
    const titleInput = await page.$('input[placeholder*="Tiêu đề"], input[placeholder*="tiêu đề"]');
    if (titleInput) {
      await titleInput.type('Áp lực học tập và mất ngủ kéo dài trước kỳ thi', { delay: 30 });
    }
    const contentTextarea = await page.$('textarea');
    if (contentTextarea) {
      await contentTextarea.type('Em cảm thấy rất hồi hộp và mệt mỏi, mong thầy cô cho em lời khuyên phương pháp cân bằng thời gian nghỉ ngơi.', { delay: 20 });
    }
    await smoothScroll(page, 300, 1.5, 10, '✉️ HÒM THƯ TÂM SỰ | Nhận mã tra cứu an toàn TAMSU-XXXX');
    await captureScene(page, 2.5, 10, '✉️ HÒM THƯ TÂM SỰ | Bảo mật danh tính học sinh 100%');

    // 4. TRA CỨU HÒM THƯ
    console.log('👉 [4/7] Tra cứu thư...');
    await page.goto(`${BASE_URL}/track`, { waitUntil: 'networkidle2' });
    await captureScene(page, 2.0, 10, '🔍 TRA CỨU HÒM THƯ | Tra cứu phản hồi bằng mã bảo mật');
    
    const codeInput = await page.$('input[placeholder*="TAMSU"], input[type="text"]');
    if (codeInput) {
      await codeInput.type('TAMSU-K7M2', { delay: 60 });
      const submitBtn = await page.$('button[type="submit"], form button');
      if (submitBtn) {
        await submitBtn.click();
        await sleep(1500);
      }
    }
    await smoothScroll(page, 400, 2.0, 10, '🔍 TRA CỨU HÒM THƯ | Phản hồi chi tiết từ chuyên gia tư vấn');
    await captureScene(page, 3.0, 10, '🔍 TRA CỨU HÒM THƯ | Lời khuyên định hướng & động viên');

    // 5. ĐẶT LỊCH HẸN TƯ VẤN
    console.log('👉 [5/7] Đặt lịch hẹn tư vấn...');
    await page.goto(`${BASE_URL}/booking`, { waitUntil: 'networkidle2' });
    await captureScene(page, 2.0, 10, '📅 ĐẶT LỊCH HẸN | Đăng ký tham vấn trực tiếp hoặc online');
    
    const bAlias = await page.$('input[placeholder*="tên"], input[placeholder*="danh"]');
    if (bAlias) await bAlias.type('Bạn học sinh lớp 12', { delay: 40 });
    await smoothScroll(page, 450, 2.0, 10, '📅 ĐẶT LỊCH HẸN | Chọn khung giờ & phương thức tư vấn');
    await captureScene(page, 2.0, 10, '📅 ĐẶT LỊCH HẸN | Chủ động kết nối phòng tâm lý học đường');

    // 6. THƯ VIỆN TÀI LIỆU
    console.log('👉 [6/7] Tài liệu & Cẩm nang...');
    await page.goto(`${BASE_URL}/resources`, { waitUntil: 'networkidle2' });
    await captureScene(page, 2.0, 10, '📚 THƯ VIỆN BÀI VIẾT | Cẩm nang chăm sóc sức khỏe tinh thần');
    await smoothScroll(page, 550, 2.0, 10, '📚 THƯ VIỆN BÀI VIẾT | Các bài viết khoa học chọn lọc');
    
    // Bấm xem chi tiết bài viết đầu tiên nếu có
    const articleLink = await page.$('a[href*="/resources/"]');
    if (articleLink) {
      await articleLink.click();
      await page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {});
      await sleep(1000);
      await captureScene(page, 2.0, 10, '📖 CHI TIẾT BÀI VIẾT | Hướng dẫn vượt qua căng thẳng học đường');
      await smoothScroll(page, 600, 2.0, 10, '📖 CHI TIẾT BÀI VIẾT | Kiến thức tâm lý ứng dụng thực tế');
    }

    // 7. CỔNG DÀNH CHO TƯ VẤN VIÊN (DASHBOARD)
    console.log('👉 [7/7] Đăng nhập Counselor Dashboard...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await captureScene(page, 1.5, 10, '🔐 ĐĂNG NHẬP | Cổng chuyên môn dành cho Tư vấn viên & Quản trị');
    
    await page.type('input[autocomplete="username"], input[type="text"]', 'counselor', { delay: 50 });
    await page.type('input[type="password"]', 'Counselor@2026', { delay: 50 });
    const loginBtn = await page.$('button[type="submit"]');
    if (loginBtn) {
      await loginBtn.click();
      await sleep(2500);
    }
    
    await captureScene(page, 3.0, 10, '📊 DASHBOARD TỔNG QUAN | Thống kê số ca rủi ro & tỷ lệ phản hồi');
    await smoothScroll(page, 500, 2.0, 10, '📊 DASHBOARD TỔNG QUAN | Biểu đồ cảnh báo rủi ro & phân bổ học sinh');

    // Tab Hòm thư quản trị
    console.log('  -> Chuyển sang Quản lý Thư tâm sự...');
    await page.goto(`${BASE_URL}/dashboard/letters`, { waitUntil: 'networkidle2' });
    await captureScene(page, 3.0, 10, '📬 QUẢN LÝ HÒM THƯ | Duyệt thư gửi đến & Soạn lời khuyên bảo mật');
    await smoothScroll(page, 450, 2.0, 10, '📬 QUẢN LÝ HÒM THƯ | Đã phản hồi & Thư đang chờ xử lý');

    // Tab Quản lý Lịch hẹn
    console.log('  -> Chuyển sang Quản lý Lịch hẹn...');
    await page.goto(`${BASE_URL}/dashboard/appointments`, { waitUntil: 'networkidle2' });
    await captureScene(page, 3.0, 10, '🗓️ QUẢN LÝ LỊCH HẸN | Danh sách đăng ký tham vấn & xác nhận lịch');
    await smoothScroll(page, 450, 2.0, 10, '🗓️ QUẢN LÝ LỊCH HẸN | Trực tiếp tại phòng tham vấn hoặc trực tuyến');

    // Tab Cảnh báo rủi ro
    console.log('  -> Chuyển sang Cảnh báo nguy cơ...');
    await page.goto(`${BASE_URL}/dashboard/alerts`, { waitUntil: 'networkidle2' });
    await captureScene(page, 3.0, 10, '🚨 CẢNH BÁO NGUY CƠ CAO | Theo dõi các ca cần hỗ trợ sớm');
    await smoothScroll(page, 400, 2.0, 10, '🚨 CẢNH BÁO NGUY CƠ CAO | Bảo đảm an toàn tuyệt đối cho học sinh');

    // KẾT THÚC TOÀN DIỆN
    console.log('✅ Hoàn tất kịch bản tour màn hình!');
  } catch (err) {
    console.error('❌ Lỗi trong quá trình quay:', err);
  } finally {
    await browser.close();
  }
}

runTour();
