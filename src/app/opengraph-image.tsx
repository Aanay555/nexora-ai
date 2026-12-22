import {ImageResponse} from 'next/og'
export const size={width:1200,height:630}
export const alt="Nexora AI for Facebook and Instagram"
export default function Card(){
 return new ImageResponse(<div style={{display:'flex',flexDirection:'column',width:'100%',height:'100%',background:'linear-gradient(125deg,#08090e,#241908)',color:'white',padding:82}}>
 <div style={{color:'#fcd34d',fontSize:42,letterSpacing:6}}>NEXORA AI</div>
 <div style={{fontSize:83,marginTop:75}}>Schedule posts and reels</div>
 <div style={{fontSize:74,color:'#fde68a'}}>for Facebook + Instagram</div>
 <div style={{marginTop:66,fontSize:34}}>Explore the guided tour in English or Urdu</div>
 </div>,size)
}
