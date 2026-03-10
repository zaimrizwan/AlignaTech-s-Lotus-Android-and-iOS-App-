<?php
require_once __DIR__."/../app/db.php";
require_once __DIR__."/../app/auth.php";
requireAuth();
$user = $_SESSION['uid'] ?? null;

// (Optional) fetch user name
$stmt = db()->prepare("SELECT * FROM Users WHERE id=?");
$stmt->execute([$user]);
$row = $stmt->fetch();
$name = $row ? htmlspecialchars($row['first_name']) : 'User';

  // Example: from your auth system
  $firstName = $row['first_name'] ?? '';
  $email = $row['email'] ?? '';
  $lastName  = $row['last_name'] ?? '';
  $fullName  = trim($firstName . ' ' . $lastName);

  $dynamic = [
    'user_first_name' => $firstName,
    'user_last_name'  => $lastName,
    'user_full_name'  => $fullName,
    'user_email'  => $email,
    "target_pro_url"  => "https://app.myaligna.com/lotus.php",
    'lotus_video_url'  => 'https://app.myaligna.com/assets/lotus-video.mp4',
    'lotus_talking_gif'=> 'https://app.myaligna.com/assets/sound-wave.gif',
    'lotus_disclaimer' => '<img src="/assets/images/aligna-horizontal-logo-black-1.png"><br>By using the Aligna Suite, you consent to collection and processing of any audio, text, and usage data to generate responses and improve quality; information is encrypted during use, flushed and deleted at the end of each session, and never stored or sold. Aligna provides general guidance only, not medical, legal, financial, psychological, or emergency advice, and does not engage in political topics; if you are under 16, use with a parent or guardian; continuing accepts our Privacy Policy and Terms.'
  ];
?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Dashboard – Targets Pro</title>
<link rel="stylesheet" href="assets/style.css">
<link rel="stylesheet" href="/assets/denis-widget.css?<?php echo time(); ?>">
<style>
:root {
    --size: 520px;
    --outer-radius: 240;
    --inner-radius: 110;
    --center-radius: 85;
    --bg-dim: rgba(0,0,0,.35);
    --slice-stroke: rgba(255,255,255,.85);
    --slice-stroke-width: 4;
    --label-color: #fff;
    --label-shadow: 0 1px 2px rgba(0,0,0,.7);
    --panel-maxw: 560px;
    --dock-h: 64px;
}  
body{
  background: url("assets/images/bluered.png") no-repeat center center fixed;
  background-size: cover;
  color:#fff;
}
.container{
  width:min(420px,100vw);
  height:100svh;
  display:flex;
  flex-direction:column;
  justify-content:space-between;
  align-items:center;
  text-align:center;
  overflow:hidden;
  position:relative;
}
.header{
  margin-top:60px;
}
.header h2{font-size:20px;margin:0;font-weight:600;}
.header p{margin:4px 0 0;font-size:15px;opacity:.9;}

.donut{
  flex:1;
  display:flex;
  align-items:center;
  justify-content:center;
}
.donut img{
  width:240px;
  max-width:80%;
  height:auto;
  filter:drop-shadow(0 4px 8px rgba(0,0,0,.3));
}

.lotus{
  margin-bottom:100px;
}
.lotus h1{
  font-size:28px;
  font-weight:700;
  margin:8px 0 0;
}
.lotus p{
  font-size:14px;
  margin:4px 0 0;
  letter-spacing:.3px;
}
.bottom-nav{
  width:100%;
  background:rgba(0,0,0,0.25);
  display:flex;
  justify-content:space-around;
  align-items:center;
  padding:10px 0;
  position:absolute;
  bottom:0;
  backdrop-filter:blur(10px);
}
.bottom-nav a{
  flex:1;
  color:#fff;
  text-decoration:none;
  display:flex;
  flex-direction:column;
  align-items:center;
  font-size:11px;
  opacity:.85;
}
.bottom-nav a img{
  width:22px; height:22px; margin-bottom:4px;
}
.bottom-nav a.active{opacity:1;}
.web-badge{
  position:absolute;
  top:16px; right:16px;
  background:#00000055;
  color:#fff; border-radius:20px;
  font-size:12px; padding:4px 10px;
}

:root { --outer: 160; --ring: 112; --seg: 18; --gap: 82; }
  body{margin:0;min-height:100svh;display:grid;place-items:center;color:#fff;font-family:Inter,system-ui,Segoe UI,Roboto,Arial,sans-serif}
  .wrap{width:min(92vw, 460px);display:grid;gap:16px}
  svg{width:100%;height:auto;display:block;border-radius: 50%;}
  .slice{transform-box:view-box;transform-origin:50% 50%;transition:transform .2s ease, filter .2s ease;cursor:pointer;outline:none}
  .slice:hover,.slice:focus-visible{transform:scale(1.03)}
  .slice circle{filter: drop-shadow(0 8px 18px rgba(0,0,0,.28))}
  .label-icon{pointer-events:none}
  .center circle{filter: drop-shadow(0 6px 14px rgba(0,0,0,.35))}
  .info{min-height:96px;padding:14px 16px;border-radius:14px;background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.02));border:1px solid rgba(255,255,255,.12)}
  .info h3{margin:.1rem 0 .25rem;font-size:18px;font-weight:800}
  .info p{margin:0;opacity:.86;line-height:1.45}
  .info.fading{animation:fade .22s ease}
  @keyframes fade{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}
  elevenlabs-convai {
    top: 10%;
}
div#info {
    background: transparent;
    border: none;
    position: relative;
    top: 65px;
}
div#info img{width:85px;}
.screen {
    background: rgb(255 255 255 / 35%);
}
.panel { width: min(92vw, var(--panel-maxw)); background: #161a22; border: 1px solid rgba(255,255,255,.1); border-radius: 16px; padding: 16px 18px;
            display: grid; grid-template-columns: 56px 1fr; gap: 14px; align-items: center;
            box-shadow: 0 6px 30px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.04); }
  .panel .ico { width: 56px; height: 56px; border-radius: 12px; background: var(--bg-dim); display: grid; place-items: center; overflow: hidden; }
  .panel .ico img { width: 70%; height: 70%; object-fit: contain; filter: drop-shadow(0 1px 1px rgba(0,0,0,.45)); }
  .panel .content h3 { margin: 0 0 4px; font-size: 18px; line-height: 1.2; }
  .panel .content p { margin: 0; color: #cdd3df; line-height: 1.5; font-size: 14px; }
</style>

</head>
<body>
  <div class="screen">
    <div class="wrap">
        <div class="info" id="info" style="text-align:center;">
          <img src="assets/images/icon_target_Pro.png" alt="Momentum" id="detailsIcon" />
          <h3>Targets Pro</h3>
          <p>The Precision of Achievement</p>
          <!-- Start ElevenLabs agent content -->
  <script>
            window.DENIS_DYNAMIC = <?= json_encode(
                $dynamic,
                JSON_HEX_TAG | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_HEX_AMP
            ); ?>;
        </script>
        <div id="denis-widget-root"></div>
         
        <h3 class="text-center align-center" style="text-align:center;font-weight:normal;font-size: 16px;margin-top:2px;">POWERED BY ALIGNA<BR><span style="font-weight:normal;">Intelligent Alignment Technology</span></h3>    
        
        <script src="/assets/denis-widget.js?<?php echo time(); ?>"></script>
        </div>    
    </div>
  </div>
  <nav class="bottom-nav">
    <a href="dashboard.php" class="active">
      <img src="assets/images/home.png" alt="Home"><span>Home</span>
    </a>
    <a href="about.php">
      <img src="assets/images/about.png" alt="About"><span>About</span>
    </a>
    <a href="profile.php">
      <img src="assets/images/user.png" alt="My Account"><span>My Account</span>
    </a>
    <a href="contact.php">
      <img src="assets/images/more.png" alt="More" style="
    margin-top: 9px;
    margin-bottom: 10px;height:auto;"><span>More</span>
    </a>
  </nav>

</div>
</body>
</html>
