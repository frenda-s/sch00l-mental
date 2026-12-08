const puppeteer = require('./node_modules/puppeteer-core');
const { PuppeteerScreenRecorder } = require('./node_modules/puppeteer-screen-recorder');
const {
  sleep,
  injectStudioEnvironment,
  moveCursorSmooth,
  cursorClickElement,
  cursorType,
  zoomToElement,
  resetZoom,
  smoothScrollTo,
  setOverlay
} = require('/home/frenda/.agents/skills/screen-record-tour/scripts/recorder-engine.js');

async function runStudioTour() {
  console.log('🎬 Khởi chạy Tour quay màn hình Studio: Cursor + Auto Focus/Zoom + 60 FPS...');

  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/chromium',
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--window-size=1920,1080',
      '--disable-notifications',
      '--hide-scrollbars=false'
    ]
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });

  const OUTPUT_VIDEO = '/home/frenda/Documents/KHKT/school-mental-health/demo_system_tour.mp4';
  const recorder = new PuppeteerScreenRecorder(page, {
    followNewTab: false,
    fps: 60,
    ffmpeg_Path: '/usr/bin/ffmpeg',
    videoFrame: { width: 1920, height: 1080 },
    aspectRatio: '16:9'
  });

  const BASE_URL = 'https://school-mental-health.frenda.workers.dev';

  await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle2' });
  await injectStudioEnvironment(page);
  await sleep(1000);

  console.log('⏺️ Bắt đầu ghi hình luồng 60 FPS...');
  await recorder.start(OUTPUT_VIDEO);

  try {
    // ---------------------------------------------
    // 1. TRANG CHỦ
    // ---------------------------------------------
    console.log('👉 [1/7] Trang chủ...');
    await injectStudioEnvironment(page);
    await setOverlay(page, 'Trang chủ', 'Nền tảng hỗ trợ sàng lọc và tư vấn tâm lý học đường THPT');
    await moveCursorSmooth(page, 500, 480, 800);
    await sleep(1500);

    // Zoom nhẹ vào tiêu đề & sứ mệnh
    await zoomToElement(page, 'h1', 1.25, 900);
    await sleep(1800);
    await resetZoom(page, 800);

    await setOverlay(page, 'Trang chủ', '8 nhóm chủ đề đánh giá & Tiêu chuẩn bảo mật ẩn danh');
    await smoothScrollTo(page, 750, 2200);
    await moveCursorSmooth(page, 950, 420, 800);
    await sleep(1800);
    await smoothScrollTo(page, 0, 1800);
    await sleep(1000);

    // ---------------------------------------------
    // 2. SÀNG LỌC TÂM LÝ
    // ---------------------------------------------
    console.log('👉 [2/7] Sàng lọc tâm lý...');
    await page.goto(`${BASE_URL}/screening`, { waitUntil: 'networkidle2' });
    await injectStudioEnvironment(page);
    await setOverlay(page, 'Sàng lọc tâm lý', 'Bảng hỏi chuẩn hóa với thang đo Likert 4 mức độ');
    await moveCursorSmooth(page, 600, 350, 800);
    await sleep(1500);

    // Tương tác tích chọn trắc nghiệm với con trỏ chuột
    const radioInputs = await page.$$('input[type="radio"]');
    if (radioInputs.length > 0) {
      for (let i = 0; i < Math.min(radioInputs.length, 6); i += 2) {
        try {
          const rect = await page.evaluate((idx) => {
            const el = document.querySelectorAll('input[type="radio"]')[idx];
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
          }, i);
          if (rect) {
            await moveCursorSmooth(page, rect.x, rect.y, 450);
            await radioInputs[i].click();
            await sleep(250);
          }
        } catch (e) {}
      }
    }

    // Auto zoom vào phần câu hỏi Likert đang làm
    await zoomToElement(page, 'input[type="radio"]', 1.3, 800);
    await sleep(1800);
    await resetZoom(page, 800);

    await smoothScrollTo(page, 750, 2000);
    await setOverlay(page, 'Sàng lọc tâm lý', 'Tự động tính điểm & hiển thị mức độ nguy cơ');
    await sleep(2000);

    // ---------------------------------------------
    // 3. GỬI HÒM THƯ TÂM SỰ
    // ---------------------------------------------
    console.log('👉 [3/7] Gửi tâm sự ẩn danh...');
    await page.goto(`${BASE_URL}/letter`, { waitUntil: 'networkidle2' });
    await injectStudioEnvironment(page);
    await setOverlay(page, 'Gửi thư tâm sự', 'Ẩn danh hoàn toàn - Không cần tạo tài khoản');
    await moveCursorSmooth(page, 650, 320, 800);
    await sleep(1200);

    // Auto-zoom vào khung viết thư
    await zoomToElement(page, 'form', 1.25, 800);
    
    // Gõ Biệt danh (input đầu tiên)
    const inputs = await page.$$('input[type="text"]');
    if (inputs.length >= 1) {
      await inputs[0].type('Học sinh lớp 12', { delay: 35 });
      await sleep(350);
    }
    // Gõ Tiêu đề (input thứ 2)
    if (inputs.length >= 2) {
      await inputs[1].type('Áp lực thi tốt nghiệp và kỳ vọng từ gia đình', { delay: 30 });
      await sleep(350);
    }
    // Gõ Nội dung
    await cursorType(page, 'textarea', 'Em cảm thấy rất căng thẳng trước kỳ thi sắp tới, mong được thầy cô tư vấn phương pháp cân bằng tâm lý.', 20);
    await sleep(800);

    await resetZoom(page, 800);
    await setOverlay(page, 'Gửi thư tâm sự', 'Nhận mã tra cứu ngẫu nhiên an toàn TAMSU-XXXX');
    await smoothScrollTo(page, 450, 1800);
    await sleep(2000);

    // ---------------------------------------------
    // 4. TRA CỨU HÒM THƯ (TAMSU-DMFG CÓ ĐẦY ĐỦ PHẢN HỒI THỰC TẾ)
    // ---------------------------------------------
    console.log('👉 [4/7] Tra cứu thư thực tế...');
    await page.goto(`${BASE_URL}/track`, { waitUntil: 'networkidle2' });
    await injectStudioEnvironment(page);
    await setOverlay(page, 'Tra cứu thư', 'Tra cứu thư và phản hồi của thầy cô bằng mã bảo mật');
    await moveCursorSmooth(page, 600, 360, 800);
    await sleep(1200);

    // Focus & Zoom vào ô nhập mã tra cứu
    await zoomToElement(page, 'input[type="text"]', 1.3, 800);
    const codeSel = 'input[placeholder*="TAMSU"], input[type="text"]';
    await cursorType(page, codeSel, 'TAMSU-DMFG', 65);
    await sleep(500);

    // Bấm nút Tra cứu
    const btnSel = 'button[type="submit"], form button';
    await cursorClickElement(page, btnSel, 600);
    await resetZoom(page, 800);
    await sleep(2500);

    // Zoom và focus vào kết quả phản hồi của thầy cô
    await setOverlay(page, 'Tra cứu thư', 'Mã TAMSU-DMFG: Đã có phản hồi từ Ban Tư Vấn');
    await smoothScrollTo(page, 550, 2200);
    await moveCursorSmooth(page, 720, 520, 800);
    await sleep(1500);

    await zoomToElement(page, 'div.border, article, .rounded-xl, .bg-white', 1.2, 900);
    await sleep(3500); // Người xem dừng lại đọc thư và phản hồi
    await resetZoom(page, 800);

    // ---------------------------------------------
    // 5. ĐẶT LỊCH HẸN TƯ VẤN
    // ---------------------------------------------
    console.log('👉 [5/7] Đặt lịch hẹn...');
    await page.goto(`${BASE_URL}/booking`, { waitUntil: 'networkidle2' });
    await injectStudioEnvironment(page);
    await setOverlay(page, 'Đặt lịch tư vấn', 'Đăng ký gặp trực tiếp tại trường hoặc qua Google Meet');
    await moveCursorSmooth(page, 650, 380, 800);
    await sleep(1500);

    const bInputs = await page.$$('input[type="text"]');
    if (bInputs.length > 0) {
      await bInputs[0].type('Bạn học sinh 11B', { delay: 35 });
    }
    await smoothScrollTo(page, 550, 2000);
    await setOverlay(page, 'Đặt lịch tư vấn', 'Lựa chọn khung giờ phù hợp và hình thức hỗ trợ');
    await sleep(2200);

    // ---------------------------------------------
    // 6. THƯ VIỆN CẨM NANG BÀI VIẾT
    // ---------------------------------------------
    console.log('👉 [6/7] Cẩm nang tài liệu...');
    await page.goto(`${BASE_URL}/resources`, { waitUntil: 'networkidle2' });
    await injectStudioEnvironment(page);
    await setOverlay(page, 'Cẩm nang sức khỏe', 'Kho bài viết và kỹ năng tâm lý học đường');
    await moveCursorSmooth(page, 500, 400, 800);
    await sleep(1500);
    await smoothScrollTo(page, 600, 2000);

    const artLink = 'a[href*="/resources/"]';
    if (await page.$(artLink)) {
      await cursorClickElement(page, artLink, 700);
      await page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {});
      await injectStudioEnvironment(page);
      await sleep(1000);
      await setOverlay(page, 'Chi tiết bài viết', 'Kiến thức khoa học và phương pháp chăm sóc tinh thần');
      await sleep(1800);
      await smoothScrollTo(page, 700, 2200);
      await sleep(2000);
    }

    // ---------------------------------------------
    // 7. CỔNG CHUYÊN MÔN COUNSELOR DASHBOARD
    // ---------------------------------------------
    console.log('👉 [7/7] Đăng nhập Counselor Dashboard...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await injectStudioEnvironment(page);
    await setOverlay(page, 'Đăng nhập', 'Cổng chuyên môn dành cho Ban tư vấn và Quản trị');
    await moveCursorSmooth(page, 650, 420, 800);
    await sleep(1200);

    // Auto zoom vào form đăng nhập
    await zoomToElement(page, 'form', 1.25, 800);
    await cursorType(page, 'input[autocomplete="username"], input[type="text"]', 'counselor', 40);
    await cursorType(page, 'input[type="password"]', 'Counselor@2026', 40);
    await cursorClickElement(page, 'button[type="submit"]', 600);
    await resetZoom(page, 800);
    await sleep(2800);

    // Dashboard Overview
    await injectStudioEnvironment(page);
    await setOverlay(page, 'Tổng quan Dashboard', 'Thống kê ca nguy cơ, tỷ lệ phản hồi và chỉ số tâm lý');
    await moveCursorSmooth(page, 400, 300, 800);
    await sleep(2000);
    await smoothScrollTo(page, 600, 2200);
    await sleep(2000);

    // Tab Hòm thư
    console.log('  -> Quản lý thư...');
    await page.goto(`${BASE_URL}/dashboard/letters`, { waitUntil: 'networkidle2' });
    await injectStudioEnvironment(page);
    await setOverlay(page, 'Quản lý thư tâm sự', 'Danh sách thư học sinh gửi đến và giao diện hồi âm');
    await moveCursorSmooth(page, 550, 350, 800);
    await sleep(2200);
    await smoothScrollTo(page, 500, 2000);
    await sleep(2000);

    // Tab Lịch hẹn
    console.log('  -> Quản lý lịch hẹn...');
    await page.goto(`${BASE_URL}/dashboard/appointments`, { waitUntil: 'networkidle2' });
    await injectStudioEnvironment(page);
    await setOverlay(page, 'Quản lý lịch hẹn', 'Danh sách đăng ký tham vấn trực tiếp và online');
    await moveCursorSmooth(page, 550, 350, 800);
    await sleep(2200);
    await smoothScrollTo(page, 450, 2000);
    await sleep(2000);

    // Tab Cảnh báo
    console.log('  -> Cảnh báo rủi ro...');
    await page.goto(`${BASE_URL}/dashboard/alerts`, { waitUntil: 'networkidle2' });
    await injectStudioEnvironment(page);
    await setOverlay(page, 'Cảnh báo nguy cơ cao', 'Phát hiện sớm các trường hợp cần can thiệp hỗ trợ');
    await moveCursorSmooth(page, 550, 350, 800);
    await sleep(3000);

    console.log('✅ Hoàn tất kịch bản studio thành công!');
  } catch (err) {
    console.error('❌ Lỗi:', err);
  } finally {
    console.log('🛑 Đang hoàn thiện và lưu video...');
    await recorder.stop();
    await browser.close();
    console.log('🎉 Hoàn tất xuất file video Studio!');
  }
}

runStudioTour();
