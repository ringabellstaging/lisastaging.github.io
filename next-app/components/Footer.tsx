import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { contactInfo } from "@/lib/contact";
import PhoneContacts from "./PhoneContacts";
import { localizedPath, translator, type Locale } from "@/lib/i18n";

export default function Footer({ locale = "en" }: { locale?: Locale }) {
  const t = translator(locale);
  const href = (path: string) => localizedPath(path, locale);
  return (
    <footer className="site-footer">
      <div className="wrap footer-main">
        <div>
          <Link href={href("/")} className="wordmark">
            oaktime<span>STAGING & STYLING</span>
          </Link>
          <p>
            {t("Thoughtful spaces.", "用心布置空间，", "用心佈置空間，")}
            <br />
            {t(
              "Memorable first impressions.",
              "留下美好印象。",
              "留下美好印象。",
            )}
          </p>
        </div>
        <div>
          <p className="eyebrow">{t("Explore", "了解更多", "瞭解更多")}</p>
          <Link href={href("/#services")}>
            {t("Our services", "我们的服务", "我們的服務")}
          </Link>
          <Link href={href("/projects")}>
            {t("Our work", "案例作品", "案例作品")}
          </Link>
          <Link href={href("/furniture")}>
            {t("Furniture sales & rentals", "家具出售与租赁", "傢俱出售與租賃")}
          </Link>
          <Link href={href("/home-staging-gta")}>
            {t("GTA service areas", "GTA 服务区域", "GTA 服務區域")}
          </Link>
          <Link href={href("/about")}>
            {t("Our story", "关于我们", "關於我們")}
          </Link>
          <Link href={href("/contact")}>
            {t("Get in touch", "联系我们", "聯繫我們")}{" "}
            <ArrowUpRight size={13} />
          </Link>
        </div>
        <div>
          <p className="eyebrow">{t("Let’s talk", "联系团队", "聯繫團隊")}</p>
          <PhoneContacts />
          <a href={`mailto:${contactInfo.email}`}>{contactInfo.email}</a>
          <a
            href={contactInfo.wechatQr}
            className="footer-wechat"
            target="_blank"
            rel="noopener"
            aria-label={t(
              "Open the WeChat QR code",
              "打开微信二维码大图",
              "開啟微信二維碼大圖",
            )}
          >
            <Image
              src={contactInfo.wechatQr}
              alt={t(
                "Scan to add us on WeChat",
                "扫码添加微信",
                "掃碼加入微信",
              )}
              width={329}
              height={329}
              unoptimized
            />
            <span>
              {t("Scan to add us on WeChat", "扫码添加微信", "掃碼加入微信")}
            </span>
          </a>
          {contactInfo.xiaohongshuUrl ? (
            <a
              href={contactInfo.xiaohongshuUrl}
              className="footer-social"
              target="_blank"
              rel="noopener"
            >
              {t("Xiaohongshu", "小红书", "小紅書")} ·{" "}
              {contactInfo.xiaohongshuId} <ArrowUpRight size={13} />
            </a>
          ) : (
            <Link href={href("/contact#social")} className="footer-social">
              {t("Xiaohongshu", "小红书", "小紅書")} ·{" "}
              {contactInfo.xiaohongshuId}
            </Link>
          )}
          <a
            href={contactInfo.facebookUrl}
            className="footer-social"
            target="_blank"
            rel="noopener"
          >
            Facebook <ArrowUpRight size={13} />
          </a>
          <a
            href={contactInfo.listing51Url}
            className="footer-social"
            target="_blank"
            rel="noopener"
          >
            {t("51.ca listing", "51 商家", "51 商家")}{" "}
            <ArrowUpRight size={13} />
          </a>
        </div>
        <div>
          <p className="eyebrow">
            {t("Based in Stouffville", "公司位于史托维尔", "公司位於史托維爾")}
          </p>
          <address>{contactInfo.address}</address>
          <p>
            {t(
              "Serving Toronto & the GTA",
              "服务多伦多及大多地区",
              "服務多倫多及大多地區",
            )}
          </p>
        </div>
      </div>
      <div className="wrap footer-bottom">
        <span>
          © {new Date().getFullYear()} Oaktime Staging · Oak Time Inc.
        </span>
        <Link href={href("/privacy")}>
          {t("Privacy", "隐私说明", "隱私說明")}
        </Link>
        <a href="#top">{t("Back to top ↑", "返回顶部 ↑", "返回頂部 ↑")}</a>
      </div>
    </footer>
  );
}
