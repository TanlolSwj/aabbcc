import sys
import easyocr
import pyautogui
import numpy as np
import io
import json

# 1. ตั้งค่า Encoding (เหมือนเดิม)
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

# 2. โหลดโมเดล **แค่นอก Loop** (ทำครั้งเดียวตอนเริ่มโปรแกรม)
# นี่คือหัวใจสำคัญที่ทำให้เร็วขึ้น!
try:
    reader = easyocr.Reader(['th', 'en'], gpu=False, verbose=False)
except Exception as e:
    # ถ้าโหลดโมเดลพัง ให้แจ้งกลับ Electron ทันที
    print(json.dumps({"status": "error", "message": f"Model Load Failed: {str(e)}"}))
    sys.stdout.flush()
    sys.exit(1)

def process_ocr(data):
    try:
        # รับค่าพิกัดจาก JSON (ไม่ใช่ sys.argv แล้ว)
        raw_x = data.get('x', 0)
        raw_y = data.get('y', 0)
        raw_w = data.get('w', 0)
        raw_h = data.get('h', 0)

        # Logic เดิมของคุณ (Scale + Padding)
        scale_factor = 1.25
        pad = 10
        
        x = int(raw_x * scale_factor)
        y = int(raw_y * scale_factor)
        w = int(raw_w * scale_factor)
        h = int(raw_h * scale_factor)

        x = max(0, x - pad)
        y = max(0, y - pad)
        w = w + (pad * 2)
        h = h + (pad * 2)

        region = (x, y, w, h) if w > 0 and h > 0 else None

        # Capture & OCR
        screenshot = pyautogui.screenshot(region=region)
        # แปลงเป็น Grayscale เล็กน้อยเพื่อความเร็ว (Optional)
        image = np.array(screenshot.convert('L')) 
        
        # อ่านข้อความ
        result = reader.readtext(image, detail=0, paragraph=True)
        full_text = " ".join(result)

        # ส่งผลลัพธ์กลับเป็น JSON
        response = {
            "status": "success",
            "text": full_text if full_text.strip() else "ไม่พบข้อความ"
        }
        # พิมพ์ JSON ออกไปเพื่อให้ Electron อ่าน
        print(json.dumps(response, ensure_ascii=False))
        
        # *** สำคัญมาก: ต้อง Flush เพื่อดันข้อมูลออกไปหา Electron ทันที ***
        sys.stdout.flush()

    except Exception as e:
        error_res = {"status": "error", "message": str(e)}
        print(json.dumps(error_res, ensure_ascii=False))
        sys.stdout.flush()

# 3. สร้าง Loop รอรับคำสั่งตลอดเวลา
if __name__ == "__main__":
    # รออ่านข้อมูลที่ Electron ส่งมาทาง stdin (ทีละบรรทัด)
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        if line == "EXIT": # สร้างคำสั่งลับไว้ปิดโปรแกรม
            break
            
        try:
            # แปลงข้อความที่ได้รับเป็น JSON Object
            input_data = json.loads(line)
            process_ocr(input_data)
        except json.JSONDecodeError:
            # กรณี Electron ส่งมาผิด Format
            pass