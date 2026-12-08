"""PDF 전처리 도구: PDF 1개에서 머리말·꼬리말 영역을 빼고 글자를 뽑아 TXT로 내려받는다."""
import pymupdf
import streamlit as st

LINE = "\n------------------------------------\n"

st.title("PDF → TXT 변환")
st.warning("개인정보가 담긴 PDF는 올리지 마세요. 파일은 Streamlit 서버로 전송돼요.")
pdf = st.file_uploader("PDF 파일 1개", type="pdf")
header_height = st.number_input("머리말 높이 (0이면 안 자름)", min_value=0, max_value=400, value=80, step=10)
footer_height = st.number_input("꼬리말 높이 (0이면 안 자름)", min_value=0, max_value=400, value=80, step=10)
st.caption("80은 교안의 논문 예제 값이에요. 본문이 잘리면 값을 줄여 주세요.")

if pdf:
    texts, has_text = [], False
    try:
        doc = pymupdf.open(stream=pdf.getvalue(), filetype="pdf")
        if doc.needs_pass or doc.page_count == 0:
            raise ValueError("암호가 있거나 페이지가 없음")
        for page in doc:
            rect = page.rect
            has_text = has_text or bool(page.get_text().strip())
            text = ""
            if header_height < rect.height - footer_height:
                text = page.get_text(clip=(0, header_height, rect.width, rect.height - footer_height))
            texts.append(text)
    except Exception:
        st.error("파일을 열 수 없어요. 손상되었거나 암호가 있는지 확인해 주세요.")
        st.stop()

    if not has_text:
        st.warning("글자가 없는 PDF예요(스캔본일 수 있어요).")
    elif not any(t.strip() for t in texts):
        st.warning("남은 글자가 없어요. 머리말·꼬리말 높이를 줄여 주세요.")
    else:
        full_text = "".join(t + LINE for t in texts)
        st.text_area("추출 결과 미리보기", full_text, height=360)
        st.download_button("TXT 내려받기", full_text.encode("utf-8"),
                           file_name=pdf.name.rsplit(".", 1)[0] + ".txt", mime="text/plain")
