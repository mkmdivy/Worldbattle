export const traits={
 port:['Port','항구','35% shorter journeys','행군 시간 −35%'],mine:['Mine','광산','+0.6 gold/s','초당 금화 +0.6'],hill:['High ground','고지','+1 reach','사거리 +1'],fort:['Fort','요새','+3 guard','방어 +3'],farm:['Farmland','평야','35% faster recruits','모병 속도 +35%'],city:['Trade hub','상업 도시','+0.6 gold/s','초당 금화 +0.6']
}
export const jobs=[['Tower','거점'],['Barracks','병영','+0.65 recruits/s','초당 모병 +0.65'],['Market','시장','+1.3 gold/s','초당 금화 +1.3'],['Watchtower','망루','+2 reach and support','사거리와 지원 피해 +2']]
export const cities=[
 ['Mountain pass','관문','Take it for free passage through every city-state.','정복하면 다른 중립국도 자유롭게 통과합니다.'],
 ['Free bank','은행 도시','Deposits earn interest. The conqueror takes the vault and collects outstanding loans.','예금에는 이자가 붙습니다. 정복자가 금고와 남은 채권을 가져갑니다.'],
 ['Horse market','마시장','Hire eight riders or capture the city for 35% shorter journeys.','기병 8명을 고용하거나 도시를 점령해 행군 시간을 35% 줄이세요.']
]
export const events={
 take:(a,b)=>[b+' took '+a,b+'군, '+a+' 점령'],fall:(a,b)=>[a+' fell to '+b,a+' 함락 · '+b+'에 편입'],
 loot:(a,b,n)=>[b+' claimed '+n+' G at '+a,b+'군, '+a+' 국고 '+n+' G 확보'],
 pass:(a,b)=>[b+' bought passage at '+a,b+'군, '+a+' 통행권 매입'],
 save:(a,b)=>[b+' deposited 30 G at '+a,b+' → '+a+' 예금 30 G'],
 cash:(a,b)=>[b+' withdrew its deposit at '+a,b+'군, '+a+' 예금 회수'],
 borrow:(a,b)=>[b+' borrowed 40 G from '+a,b+'군, '+a+'에서 40 G 차입'],
 hire:(a,b)=>[b+' hired eight riders at '+a,b+'군, '+a+' 기병 8명 고용'],
 ally:(a,b)=>[b+' allied with '+a,b+' · '+a+' 동맹 체결'],
 refuge:(a,b,n)=>[n+' artisans fled '+a+' for '+b,a+' 기술자 '+n+'명, '+b+' 피난']
}
// Short source excerpts. Punctuation supplied for the classical Chinese.
export const sources=[
 ['water retains no constant shape','水無常形','Sun Tzu · VI · Lionel Giles, 1910','손자병법 · 허실편','https://www.gutenberg.org/cache/epub/66706/pg66706-images.html'],
 ['璧則猶是也，雖然馬齒亦益長矣。','璧則猶是也，雖然馬齒亦益長矣。','Han Feizi · Ten Faults · original','한비자 · 십과편','https://zh.wikisource.org/zh-hant/韓非子_(四庫全書本)/卷03'],
 ['supreme excellence consists in breaking the enemy’s resistance without fighting.','不戰而屈人之兵','Sun Tzu · III · Lionel Giles, 1910','손자병법 · 모공편','https://www.gutenberg.org/cache/epub/66706/pg66706-images.html']
]
