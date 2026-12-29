#version 300 es
precision highp float;
uniform vec2 center;
uniform float radius,night,dusk,detail;
uniform mat3 world;
uniform sampler2D relief,cloud;
out vec4 fragColor;
const float D=4.2;
const float PI=3.14159265359;
const vec3 eye=vec3(0.,0.,D);
vec2 uv(vec3 p) {
 vec3 n=normalize(world*p);
 return vec2(.5+atan(n.x,n.z)/(2.*PI), .5-asin(clamp(n.y,-1.,1.))/PI);
}
float grain(vec2 p) {
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z)-.5;
}
// Derivatives are in unwrapped longitude, including at 180 degrees.
vec2 grad(vec2 p){return vec2(p.x-floor(p.x+.5),p.y);}
void main(){
 vec2 px=gl_FragCoord.xy-center;
 vec2 v=px/radius;
 float r=length(v);
 if(r>1.+2./radius){discard;}
 vec3 dir=normalize(vec3(v,-sqrt(D*D-1.)));
 float b=-dot(eye,dir);
 float disc=b*b-D*D+1.;
 vec3 n=normalize(eye+dir*(b-sqrt(max(0.,disc))));
 vec2 ll=uv(n);
 vec2 dx=grad(dFdx(ll)),dy=grad(dFdy(ll));
 vec3 m=textureGrad(relief,ll,dx,dy).rgb;
 vec3 sun=normalize(vec3(-.73,.76,.63));
 float diffuse=dot(n,sun),facing=clamp(dot(-dir,n),0.,1.);
 float lit=clamp(.52+.58*diffuse,0.,1.);
 float water=smoothstep(.078,.225,m.b-m.r)*(1.-smoothstep(.73,.88,m.r));
 float bright=dot(m,vec3(.26,.59,.15));
 float mineral=smoothstep(-.05,.085,m.r-m.g+.009);
 vec3 land=vec3(.79,.77,.57)+vec3(.16,.04,-.02)*mineral;
 land=mix(land,vec3(.98,.96,.89),smoothstep(.78,.932,bright));
 land+=vec3(.98,.98,.96)*(bright-.746)*1.3;
 float seabed=clamp((m.g-.493)*4.8,0.,1.);
 vec3 sea=mix(vec3(.069,.214,.24),vec3(.26,.53,.53),seabed);
 sea+=vec3(.2,.23,.2)*smoothstep(.64,.74,m.g);
 vec3 printColor=mix(land,sea,water);
 float an=dot(n,normalize(sun-dir));
 float shine=pow(max(0.,an),24.)*.19+pow(max(0.,an),110.)*.16;
 vec3 base=printColor*mix(vec3(.3,.36,.41),vec3(1.13,1.09,1.02),lit);
 base+=water*shine*vec3(1.,.93,.74);
 vec2 deg=(ll-.5)*vec2(360.,180.);
 vec2 stepPx=abs(dx+vec2(1.e-8))+abs(dy);
 vec2 width=max(stepPx*vec2(360.,180.),vec2(.00001));
 vec2 d=abs(fract(deg/15.+.5)-.5)*15./width;
 float rule=1.-smoothstep(.08,.72,min(d.x,d.y));
 float special=min(min(abs(abs(deg.y)-23.436),abs(abs(deg.y)-66.564)),abs(deg.y));
 rule=max(rule,.85*(1.-smoothstep(.12,1.05,special/width.y)));
 base=mix(base,mix(vec3(.34,.22,.10),vec3(.96,.91,.72),water),rule*(.19+.075*water)*smoothstep(.09,.52,facing));
 // Cloud shell has an independent, slightly larger intersection radius.
 float cdist=b-sqrt(max(0.,disc+.0171));
 vec2 cuv=uv(eye+dir*cdist);
 float density=textureGrad(cloud,cuv,dx,dy).r;
 float shadow=textureGrad(cloud,uv(n+sun*.016),dx,dy).r;
 base*=1.-.13*shadow;
 base=mix(base,vec3(1.,.98,.92)*(.65+.37*lit),density*(.41+.14*water)*detail);
 base*=mix(vec3(1.),vec3(1.06,.95,.84),dusk);
 base*=mix(vec3(1.),vec3(.77,.79,.84),night);
 float fresnel=pow(1.-facing,3.);
 base=mix(base,vec3(.79,.89,.89)*(.79+.22*lit),.44*fresnel);
 base+=pow(1.-facing,10.)*vec3(.12,.13,.115);
 base+=grain(gl_FragCoord.xy)*(.029+.011*water);
 float alpha=1.-smoothstep(-.8,.85,(r-1.)*radius);
 fragColor=vec4(base,alpha);
}
