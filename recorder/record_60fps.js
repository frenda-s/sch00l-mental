const puppeteer = require('./node_modules/puppeteer-core');
const { PuppeteerScreenRecorder } = require('./node_modules/puppeteer-screen-recorder');

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function setOverlay(page, title, subtitle = '') {
  await page.evaluate((t, s) => {
    let el = document.getElementById('clean-minimal-badge');
    if (!el) {
      el = document.createElement('div');
      el.id = 'clean-minimal-badge';
      // Style tối giản: font hệ thống sạch sẽ, nền tối đen mờ nhẹ, viền mảnh đơn sắc, không màu mè
      el.style.position = 'fixed';
      el.style.top = '24px';
      el.style.right = '28px';
      el.style.zIndex = '99999999';
      el.style.backgroundColor = '#18181b'; // zinc-900 đen đơn sắc
      el.style.color = '#ffffff';
      el.style.border = '1px solid #3f3f46'; // zinc-700
      el.style.borderRadius = '8px';
      el.style.padding = '10px 18px';
      el.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
      el.style.pointerEvents = 'none';
      el.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.35)';
      document.body.appendChild(el);
    }
    let html = `<div style="font-size: 15px; font-weight: 600; line-height: 1.3; color: #f4f4f5;">${t}</div>`;
    if (s) {
      html += `<div style="font-size: 12px; font-weight: 400; color: #a1a1aa; margin-top: 3px;">${s}</div>`;
    }
    el.innerHTML = html;
  }, title, subtitle);
}

async function smoothScrollTo(page, targetY, durationMs = 1500) {
  await page.evaluate(async (endY, duration) => {
    const startY = window.scrollY;
    const diff = endY - startY;
    const startTime = performance.now();
    return new Promise(resolve => {
      function step(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Easing mượt mà
        const ease = progress < 0.5 ? 2 * progress * progress : -1 + (4 - 2 * progress) * progress;
        window.scrollTo(0, startY + diff * ease);
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          resolve();
        }
      }
      requestAnimationFrame(step);
    });
  }, targetY, durationMs);
  await sleep(durationMs + 200);
}

async function runTour60Fps() {
  console.log('🎬 Bắt đầu quay màn hình 1080p @ 60 FPS (True 60fps)...');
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

  const recorderConfig = {
    followNewTab: false,
    fps: 60,
    ffmpeg_Path: '/usr/bin/ffmpeg',
    videoFrame: {
      width: 1920,
      height: 1080
    },
    aspectRatio: '16:9'
  };

  const recorder = new PuppeteerScreenRecorder(page, recorderConfig);
  const OUTPUT_VIDEO = '/home/frenda/Documents/KHKT/school-mental-health/demo_system_tour.mp4';

  const BASE_URL = 'https://school-mental-health.frenda.workers.dev';

  await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle2' });
  await sleep(1000);

  // Bắt đầu ghi hình video 60 FPS
  console.log('⏺️ Bắt đầu ghi hình luồng video...');
  await recorder.start(OUTPUT_VIDEO);

  try {
    // 1. TRANG CHỦ
    console.log('👉 [1/7] Trang chủ...');
    await setOverlay(page, 'Trang chủ', 'Nền tảng hỗ trợ sàng lọc và tư vấn tâm lý học đường THPT');
    await sleep(2500);
    await setOverlay(page, 'Trang chủ', '8 nhóm chủ đề sàng lọc & Tiêu chuẩn bảo mật ẩn danh');
    await smoothScrollTo(page, 750, 2200);
    await sleep(1800);
    await smoothScrollTo(page, 0, 1800);
    await sleep(1000);

    // 2. SÀNG LỌC TÂM LÝ
    console.log('👉 [2/7] Sàng lọc tâm lý...');
    await page.goto(`${BASE_URL}/screening`, { waitUntil: 'networkidle2' });
    await sleep(800);
    await setOverlay(page, 'Sàng lọc tâm lý', 'Bảng hỏi chuẩn hóa với thang đo Likert 4 mức độ');
    await sleep(1800);

    // Tương tác trả lời khảo sát demo
    const radioInputs = await page.$$('input[type="radio"]');
    for (let i = 0; i < Math.min(radioInputs.length, 12); i += 2) {
      try {
        await radioInputs[i].click();
        await sleep(180);
      } catch (e) {}
    }
    await smoothScrollTo(page, 750, 2200);
    await setOverlay(page, 'Sàng lọc tâm lý', 'Tự động tính điểm & hiển thị mức độ nguy cơ');
    await sleep(2200);

    // 3. GỬI HÒM THƯ TÂM SỰ
    console.log('👉 [3/7] Gửi tâm sự ẩn danh...');
    await page.goto(`${BASE_URL}/letter`, { waitUntil: 'networkidle2' });
    await sleep(800);
    await setOverlay(page, 'Gửi thư tâm sự', 'Ẩn danh hoàn toàn - Không cần đăng nhập');
    await sleep(1500);

    const aliasInput = await page.$('input[placeholder*="Biệt danh"], input[placeholder*="tên"], input[type="text"]');
    if (aliasInput) {
      await aliasInput.type('Học sinh lớp 12', { delay: 40 });
    }
    const titleInput = await page.$('input[placeholder*="Tiêu đề"], input[placeholder*="tiêu đề"]');
    if (titleInput) {
      await titleInput.type('Áp lực thi tốt nghiệp và kỳ vọng từ gia đình', { delay: 35 });
    }
    const contentTextarea = await page.$('textarea');
    if (contentTextarea) {
      await contentTextarea.type('Em cảm thấy rất căng thẳng trước kỳ thi sắp tới, mong được thầy cô tư vấn phương pháp cân bằng tâm lý.', { delay: 20 });
    }
    await sleep(1000);
    await setOverlay(page, 'Gửi thư tâm sự', 'Nhận mã tra cứu riêng an toàn TAMSU-XXXX');
    await smoothScrollTo(page, 400, 1800);
    await sleep(2000);

    // 4. TRA CỨU HÒM THƯ (DÙNG MÃ THẬT CÓ PHẢN HỒI: TAMSU-DMFG)
    console.log('👉 [4/7] Tra cứu thư thực tế...');
    await page.goto(`${BASE_URL}/track`, { waitUntil: 'networkidle2' });
    await sleep(800);
    await setOverlay(page, 'Tra cứu thư', 'Tra cứu thư và phản hồi của thầy cô bằng mã số');
    await sleep(1500);

    const codeInput = await page.$('input[placeholder*="TAMSU"], input[type="text"]');
    if (codeInput) {
      await codeInput.type('TAMSU-DMFG', { delay: 70 });
      await sleep(600);
      const submitBtn = await page.$('button[type="submit"], form button');
      if (submitBtn) {
        await submitBtn.click();
        await sleep(2500);
      }
    }
    await setOverlay(page, 'Tra cứu thư', 'Mã TAMSU-DMFG: Đã có phản hồi từ Ban Tư Vấn');
    await sleep(2000);
    await smoothScrollTo(page, 550, 2500);
    await sleep(3500); // Dừng lại đọc thư và phản hồi

    // 5. ĐẶT LỊCH HẸN TƯ VẤN
    console.log('👉 [5/7] Đặt lịch hẹn...');
    await page.goto(`${BASE_URL}/booking`, { waitUntil: 'networkidle2' });
    await sleep(800);
    await setOverlay(page, 'Đặt lịch tư vấn', 'Đăng ký gặp trực tiếp tại phòng tham vấn hoặc trực tuyến');
    await sleep(1800);

    const bAlias = await page.$('input[placeholder*="tên"], input[placeholder*="danh"]');
    if (bAlias) await bAlias.type('Bạn học sinh 11B', { delay: 40 });
    await smoothScrollTo(page, 550, 2200);
    await setOverlay(page, 'Đặt lịch tư vấn', 'Lựa chọn khung giờ phù hợp và hình thức hỗ trợ');
    await sleep(2200);

    // 6. TÀI LIỆU CẨM NANG
    console.log('👉 [6/7] Cẩm nang tài liệu...');
    await page.goto(`${BASE_URL}/resources`, { waitUntil: 'networkidle2' });
    await sleep(800);
    await setOverlay(page, 'Cẩm nang sức khỏe', 'Kho bài viết và kỹ năng tâm lý học đường');
    await sleep(1800);
    await smoothScrollTo(page, 650, 2200);

    const articleLink = await page.$('a[href*="/resources/"]');
    if (articleLink) {
      await articleLink.click();
      await page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => {});
      await sleep(1000);
      await setOverlay(page, 'Chi tiết bài viết', 'Kiến thức khoa học và phương pháp chăm sóc tinh thần');
      await sleep(2000);
      await smoothScrollTo(page, 700, 2500);
      await sleep(2000);
    }

    // 7. CỔNG CHUYÊN MÔN DÀNH CHO TƯ VẤN VIÊN
    console.log('👉 [7/7] Đăng nhập Counselor Dashboard...');
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle2' });
    await sleep(800);
    await setOverlay(page, 'Đăng nhập', 'Cổng chuyên môn dành cho Ban tư vấn và Quản trị');
    await sleep(1200);

    await page.type('input[autocomplete="username"], input[type="text"]', 'counselor', { delay: 40 });
    await page.type('input[type="password"]', 'Counselor@2026', { delay: 40 });
    const loginBtn = await page.$('button[type="submit"]');
    if (loginBtn) {
      await loginBtn.click();
      await sleep(2800);
    }

    // Dashboard Overview
    await setOverlay(page, 'Tổng quan Dashboard', 'Thống kê ca nguy cơ, tỷ lệ phản hồi và chỉ số tâm lý');
    await sleep(2500);
    await smoothScrollTo(page, 600, 2500);
    await sleep(2200);

    // Dashboard Letters
    console.log('  -> Quản lý thư...');
    await page.goto(`${BASE_URL}/dashboard/letters`, { waitUntil: 'networkidle2' });
    await sleep(1000);
    await setOverlay(page, 'Quản lý thư tâm sự', 'Danh sách thư học sinh gửi đến và giao diện hồi âm');
    await sleep(2500);
    await smoothScrollTo(page, 500, 2200);
    await sleep(2000);

    // Dashboard Appointments
    console.log('  -> Quản lý lịch hẹn...');
    await page.goto(`${BASE_URL}/dashboard/appointments`, { waitUntil: 'networkidle2' });
    await sleep(1000);
    await setOverlay(page, 'Quản lý lịch hẹn', 'Danh sách đăng ký tham vấn trực tiếp và online');
    await sleep(2500);
    await smoothScrollTo(page, 450, 2000);
    await sleep(2000);

    // Dashboard Alerts
    console.log('  -> Cảnh báo rủi ro...');
    await page.goto(`${BASE_URL}/dashboard/alerts`, { waitUntil: 'networkidle2' });
    await sleep(1000);
    await setOverlay(page, 'Cảnh báo nguy cơ cao', 'Phát hiện sớm các trường hợp cần can thiệp hỗ trợ');
    await sleep(3000);

    console.log('✅ Đã quay xong toàn bộ kịch bản!');
  } catch (err) {
    console.error('❌ Lỗi:', err);
  } finally {
    console.log('🛑 Đang lưu và đóng video stream...');
    await recorder.stop();
    await browser.close();
    console.log('🎉 Hoàn tất xuất file video!');
  }
}

runTour60Fps();
