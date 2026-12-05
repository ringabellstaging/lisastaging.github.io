// The business's own pages on other sites. List only pages we control.
const facebookUrl =
  "https://www.facebook.com/p/Oaktime-Staging-61574262076090/";
const listing51Url = "https://merchant.51.ca/merchants/6755";
// Paste the confirmed Xiaohongshu profile address here. Until then the site
// shows only the account ID and never guesses a profile URL.
const xiaohongshuUrl = "";

// Public business details shared by the contact page and footer.
export const contactInfo = {
  email: "Oaktimeinc@gmail.com",
  englishPhone: "(416) 877-1878",
  englishPhoneHref: "tel:+14168771878",
  mandarinPhone: "(416) 939-3962",
  mandarinPhoneHref: "tel:+14169393962",
  address: "13036 McCowan Rd, Stouffville, ON L4A3Y4",
  wechatQr: "/images/brand/wechat-lisa.jpg",
  xiaohongshuId: "Oaktime",
  xiaohongshuUrl,
  facebookUrl,
  listing51Url,
  // Published as schema.org sameAs and linked from the footer, so search
  // engines connect these pages to this website.
  profiles: [facebookUrl, listing51Url, xiaohongshuUrl].filter(Boolean),
};
