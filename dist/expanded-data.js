// Sourced reference versions, added without editing the original 18 records.
// Column order is decoded in the mapping after the records.
{
  Object.assign(COUNTRY, {
    KOR:["韩国","亚洲",127.8,36.2], VNM:["越南","亚洲",107.5,15.8],
    IND:["印度","亚洲",79,22.8], GBR:["英国","欧洲",-2.4,54.3],
    AUT:["奥地利","欧洲",14.1,47.6], DEU:["德国","欧洲",10.5,51.1],
    PRT:["葡萄牙","欧洲",-8,39.6], COL:["哥伦比亚","南美洲",-73.1,4.5],
    MAR:["摩洛哥","非洲",-6.3,31.9]
  });
  const extraTags={
    "乳脂与糖香":"蜂蜜 糖蜜 糖浆 红糖 枫糖 酸奶",
    "花果与果酸":"草莓 苹果 樱桃 柠檬 橙香 蓝莓 枣香 玫瑰 覆盆子 菠萝 橙花",
    "茶与香料":"豆蔻 薄荷 丁香 茴香",
    "烘焙与谷物":"杏仁 开心果 芝麻 玉米 粗麦粉 甜薯 荸荠"
  };
  for(const [category,tags] of Object.entries(extraTags)){
    tags.split(" ").forEach(tag=>{FLAVORS[tag]=category;});
  }
  const selectedVersions=[
    // id, Chinese, original title, country, mesh family, tags, sweetness, difficulty,
    // active + resting minutes, equipment, description, key ingredients, steps, source, flags
    ["dorayaki","铜锣烧","Dorayaki · どら焼き","JPN","crepe","红豆 蜂蜜 蛋香",3,2,22,15,"电煎锅|打蛋器","两片蜂蜜松饼夹甜红豆馅","鸡蛋2个、蜂蜜15g、糖30g、面粉110g、红豆馅100g","将鸡蛋、糖和蜂蜜拌匀，加入面粉和少量膨松剂，静置。|面糊分小份，在平底锅两面煎熟。|夹入成品红豆馅，轻压两片边缘。","https://www.justonecookbook.com/dorayaki-japanese-red-bean-pancake/","","电煎锅可替代炉灶平底锅。"],
    ["strawberry-cake","日式草莓奶油蛋糕","Strawberry shortcake · 苺のショートケーキ","JPN","layer","草莓 奶香 蛋香",3,4,75,80,"烤箱|打蛋器|冰箱","轻海绵夹草莓和淡奶油","鸡蛋、细砂糖、低筋面粉、淡奶油、草莓","打发鸡蛋与糖，轻拌面粉，烤成海绵胚。|放凉后横切，夹入打发淡奶油和草莓片。|用薄奶油抹面，放上整颗或半颗草莓，冷藏定型。","https://www.justonecookbook.com/japanese-strawberry-shortcake/","F","日本圣诞档案版本，也用于生日等场合。"],
    ["souffle-cheesecake","日式轻乳酪蛋糕","Soufflé cheesecake · スフレチーズケーキ","JPN","layer","芝士 奶香 蛋香 柠檬",2,5,100,120,"烤箱|打蛋器|冰箱","水浴烘烤，口感轻而湿润","奶油奶酪、牛奶、蛋黄蛋白、低筋面粉、糖、柠檬汁","将奶酪、牛奶和蛋黄混匀，再筛入面粉。|将打发的蛋白分次翻拌入奶酪糊。|入水浴低温烘烤，缓慢降温后冷藏。","https://www.justonecookbook.com/souffle-japanese-cheesecake/"],
    ["anmitsu","水果蜜豆寒天","Anmitsu · あんみつ","JPN","fruit","红豆 糯米 红糖 草莓",3,1,12,0,"小碗|小勺","冰爽寒天搭配红豆、白玉和黑糖蜜","即食原味寒天100g、蜜红豆40g、白玉丸子3颗、草莓30g、黑糖蜜10mL","将即食寒天切丁，置于碗底。|加入成品白玉、蜜红豆和洗净切块的草莓。|淋黑糖蜜后即食。","https://www.justonecookbook.com/anmitsu/","D","宿舍组装版使用熟白玉和即食寒天，省略冰淇淋。"],
    ["hong-kong-egg-tart","港式蛋挞","Hong Kong egg tart · 港式蛋撻","CHN","tart","黄油 蛋香 奶香",3,4,65,45,"烤箱|挞模|筛网","酥皮裹着细滑蛋奶馅","面粉、黄油、鸡蛋、淡奶、糖","将面团与黄油层折叠，冷却后再擀开压入挞模。|用糖水与蛋液、淡奶调成馅，过滤后倒入酥皮。|烘烤至馅心轻颤而没有液态蛋液，再取出放凉。","https://thewoksoflife.com/hong-kong-egg-tarts/","","采样为香港茶点版本。"],
    ["almond-cookies-cn","中式杏仁酥饼","Chinese almond cookies","CHN","cookie","杏仁 黄油 蛋香",3,2,32,30,"烤箱|烤盘","杏仁酥饼表面刷蛋液后烤成金黄色","杏仁粉、杏仁、面粉、黄油、糖、鸡蛋","将黄油、干料和部分蛋液混合成可塑形的面团。|分成小圆饼，压上杏仁并刷蛋液。|烤至边缘转金黄，放凉后口感变酥。","https://thewoksoflife.com/almond-cookies-chinese/","F","收录参考来源的中式新年酥饼版本。"],
    ["hotteok","韩国糖馅煎饼","Hotteok · 호떡","KOR","fried","红糖 肉桂 核桃",4,3,30,75,"电煎锅|铲子","外皮煎脆，糖馅带肉桂和核桃","面粉、酵母、红糖、肉桂粉、核桃仁","和成酵母面团，盖好发酵后分份。|将红糖、肉桂和核桃混成馅，包入面团。|用少量油煎至两面金黄，中途轻压成圆饼。","https://www.maangchi.com/recipe/hotteok"],
    ["patbingsu","红豆刨冰","Patbingsu · 팥빙수","KOR","pudding","红豆 炼乳 草莓 糯米",3,1,8,0,"小碗|小勺","细冰搭配甜红豆、炼乳和水果","即时刨冰150g、熟蜜红豆40g、草莓50g、炼乳15g、即食米糕20g","将现成刨冰盛入碗中。|放上甜红豆、草莓片和切小的米糕。|淋炼乳后马上食用。","https://www.maangchi.com/recipe/patbingsu","D","宿舍装配版使用即买即用的刨冰，不需要在宿舍制作冰块。"],
    ["tub-tim-grob","泰式红宝石甜品","Tub tim grob · ทับทิมกรอบ","THA","pudding","椰香 荸荠 糖浆",3,3,35,25,"电煮锅|滤勺|冰箱","红色荸荠裹木薯粉，盛在清凉香兰椰奶中","荸荠、木薯粉、椰奶、香兰叶、糖、食用色素","将荸荠切小粒并染色，薄裹木薯粉。|水煮至包衣透明，用滤勺移入凉水。|椰奶与香兰叶煮香，放凉后加糖浆和荸荠。","https://hot-thai-kitchen.com/tub-tim-grob/"],
    ["che-ba-mau","越南三色甜品","Chè ba màu","VNM","pudding","红豆 椰香 糖浆",3,3,45,60,"电煮锅|高杯|冰箱","红豆、绿豆和绿凉粉层叠，浇椰奶","红豆、去皮绿豆、香兰琼脂冻、椰奶、糖","将两种豆分别煮软，按口味调甜。|准备香兰琼脂冻并冷却后切条。|将豆、凉粉与碎冰分层，最后加椰奶。","https://www.hungryhuy.com/che-ba-mau/"],
    ["gulab-jamun","印度奶球糖浆甜点","Gulab jamun","IND","sphere","奶香 豆蔻 玫瑰 糖浆",5,3,45,90,"深锅|漏勺","奶粉面团炸成深金色，浸入豆蔻糖浆","奶粉、面粉、牛奶、糖、豆蔻、玫瑰水","将奶粉和少量面粉用牛奶调成软团，分成细滑小球。|低至中火分批炸至均匀棕色。|转入温热的豆蔻玫瑰糖浆，待充分吸收再食用。","https://www.indianhealthyrecipes.com/gulab-jamun-recipe-using-milk-powder/","F","以印度节庆常见的奶粉配方为参考。"],
    ["kheer","印度豆蔻米布丁","Chawal ki kheer","IND","pudding","奶香 米香 豆蔻 杏仁 开心果",3,2,25,0,"电煮锅|小勺","奶香谷物配豆蔻和坚果","熟米饭80g、牛奶220mL、糖15g、豆蔻粉少许、杏仁与开心果10g","用电煮锅把牛奶与熟米饭持续轻煮至浓稠。|加入糖和豆蔻粉搅匀，再略煮。|盛碗后加坚果碎，可温食。","https://www.indianhealthyrecipes.com/rice-kheer-recipe-chawal-ki-kheer/","D","宿舍参考版用熟米饭和电煮锅替代长时间煮生米。"],
    // EUROPE
    ["macaron","覆盆子巧克力马卡龙","Macarons framboise-chocolat","FRA","macaron","杏仁 可可 覆盆子 奶香",4,5,55,75,"烤箱|打蛋器|裱花袋|糖温计","红色杏仁蛋白壳夹巧克力和覆盆子","杏仁粉、糖粉、蛋白、糖、淡奶油、黑巧克力、黄油、覆盆子果酱","把糖粉、杏仁粉与部分蛋白拌成糊，用其余蛋白和热糖浆打成蛋白霜。|翻拌后挤圆，静置结皮再烤熟。|将冷却外壳配对，用巧克力甘纳许与覆盆子酱夹馅。","https://www.bbcgoodfood.com/recipes/macarons","","收录法式夹心甜点的一种覆盆子巧克力味配方。"],
    ["clafoutis","迷你法式樱桃布丁","Clafoutis aux cerises","FRA","custard","樱桃 蛋香 奶香 杏仁",3,2,35,10,"烤箱|耐热小烤皿|小锅","酸甜樱桃嵌在烘烤蛋奶面糊里","去核樱桃、樱桃白兰地、鸡蛋、淡奶油、面粉、糖、杏仁香精","短煮樱桃和糖浆，另以蛋、奶油和面粉调面糊，可加杏仁香精。|将樱桃分进抹过黄油的小烤皿，浇面糊和少许樱桃糖浆。|烤至顶面浅金并完全凝固，温热食用。","https://www.bbcgoodfood.com/recipes/mini-cherry-clafoutis","","含酒参考版。杏仁香精在原方中可选，本样本按加入标注。"],
    ["gingerbread","英式圣诞姜饼人","Gingerbread man","GBR","cookie","姜香 肉桂 黄油 糖浆 红糖",3,2,60,20,"烤箱|饼干模|小锅","脆饼带浓姜香，表面点糖霜","黄油、黑糖、金黄糖浆、面粉、姜粉、肉桂、糖粉","融化黄油、黑糖及糖浆，和到混合过的干料里。|擀薄后切姜饼人，烤至边缘金黄后放凉。|用少量水调糖霜，画上细线和纽扣。","https://www.bbcgoodfood.com/recipes/gingerbread-men-0","F","姜饼有跨地区传统，这条按英国圣诞配方归类。"],
    ["eton-mess","伊顿草莓蛋白霜杯","Eton mess","GBR","meringue","草莓 奶香 蛋香",3,1,10,0,"小碗|小勺","压碎的脆蛋白霜和新鲜草莓拌奶油","草莓120g、现成脆蛋白霜30g、即食打发奶油60g","洗净草莓，切小块，取一部分压成汁。|把脆蛋白霜稍掰碎，与草莓和奶油松松混合。|分杯后淋草莓汁，即刻食用。","https://www.bbcgoodfood.com/recipes/eton-mess","D","宿舍组装版使用即食奶油和成品蛋白霜，省去烤制。"],
    ["sticky-toffee","太妃椰枣布丁","Sticky toffee pudding","GBR","layer","枣香 奶香 焦糖 黄油 糖蜜",5,3,85,30,"烤箱|小锅|小烤模","椰枣蛋糕吸满温热太妃汁","椰枣、面粉、鸡蛋、糖、黄油、糖蜜、淡奶油","浸软并压碎椰枣，拌入黄油蛋糊和面粉。|分进烤模，烤到中心定型。|将黄油、深色糖、糖蜜和淡奶油煮成太妃汁，浇在温蛋糕上。","https://www.bbcgoodfood.com/recipes/ultimate-sticky-toffee-pudding"],
    ["apple-strudel","奥地利苹果卷","Apfelstrudel","AUT","roll","苹果 肉桂 黄油 葡萄干",3,5,95,60,"烤箱|擀面杖|烤盘","薄面皮卷起苹果、肉桂和葡萄干","面粉、黄油、苹果、葡萄干、糖、肉桂、面包碎","面团揉至有弹性，抹油并静置。|拉成薄面皮，刷黄油并铺苹果肉桂馅和面包碎。|借布卷合，刷黄油后烤至表皮酥脆。","https://www.kingarthurbaking.com/recipes/apple-strudel-recipe"],
    ["stollen","德式圣诞史多伦","Christstollen","DEU","pastry","杏仁 黄油 葡萄干 柠檬",4,4,75,180,"烤箱|烤盘|搅拌机","沉甸甸的黄油果干甜面包，外层扑糖粉","高筋面粉、酵母、黄油、葡萄干、蜜饯果皮、杏仁膏、糖粉","把干果拌入酵母面团，静置使面团有一定膨胀。|整成长条并包入杏仁膏，二次发酵。|烤熟后趁温涂融黄油，冷却再扑糖粉。","https://www.kingarthurbaking.com/recipes/christmas-stollen-recipe","F"],
    ["pasteis","葡式蛋挞","Pastéis de nata","PRT","tart","蛋香 奶香 黄油 肉桂 柠檬",4,5,85,60,"烤箱|挞模|小锅|冰箱","薄酥边围住带肉桂和柠檬香的蛋奶心","面粉、黄油、牛奶、蛋黄、糖、肉桂棒、柠檬皮","折叠面团和黄油形成酥层，冷却再分切压模。|以肉桂柠檬奶液、糖浆和蛋黄制作馅料，放凉后注入挞壳。|高温烘烤至酥边成形、奶馅表面出现深色斑点。","https://www.bbcgoodfood.com/recipes/pasteis-de-nata","","参考 Nuno Mendes 的配方。"],
    ["panna-cotta","香草奶冻","Panna cotta alla vaniglia","ITA","custard","奶香 香草",2,2,15,180,"电煮锅|冰箱|小杯","香草淡奶油形成软嫩奶冻","淡奶油100mL、牛奶60mL、细砂糖15g、香草少许、吉利丁约2g","按包装用冷水泡软吉利丁。|用电煮锅加热奶油、牛奶、糖与香草，离热后搅入吉利丁。|分杯冷藏至凝固，可直接端杯食用。","https://www.bbcgoodfood.com/recipes/panna-cotta","D","小杯宿舍参考版省去脱模，吉利丁用量按包装调整。"],
    ["cannoli","西西里奶酪甜筒","Cannoli siciliani","ITA","roll","芝士 可可 开心果 橙香",4,5,80,90,"深锅|卷管模|冰箱|裱花袋","酥脆卷壳挤入甜里科塔奶酪","面粉、里科塔、糖、巧克力碎、开心果、蜜橙皮、马萨拉酒","擀薄面皮后切片，绕卷管模炸至酥脆。|让里科塔沥去多余乳清，拌糖与巧克力碎。|食用前挤馅，端头加开心果碎或蜜橙皮。","https://www.giallozafferano.com/recipes/sicilian-cannoli.html","","收录西西里版本，开心果与蜜橙皮按橙香装饰组合标注。"],
    // AMERICAS
    ["butter-tarts","加拿大黄油挞","Butter tarts","CAN","tart","黄油 红糖 蛋香 葡萄干",5,3,48,55,"烤箱|挞模|冰箱","短酥皮包住带葡萄干的浓稠黄油糖馅","面粉、黄油、红糖、玉米糖浆、鸡蛋、葡萄干","将冷油脂与面粉拌至粗屑，加冷水和成酥皮后冷藏。|擀皮入模，放上葡萄干后注入黄油糖馅。|烤到酥皮金黄，冷却后脱模。","https://www.canadianliving.com/food/baking-and-desserts/recipe/best-butter-tarts"],
    ["blueberry-grunt","新斯科舍蓝莓焗软饼","Nova Scotia blueberry grunt","CAN","pastry","蓝莓 柠檬 黄油 奶香",3,2,40,10,"烤箱|深派盘","蓝莓酱托住松软饼团，略带果酸","野生蓝莓、糖、柠檬汁、面粉、泡打粉、黄油、牛奶","将蓝莓、糖和柠檬汁放进深烤盘。|用黄油、面粉和牛奶制成柔软饼团，分块铺在浆果上。|烘烤至饼团熟透，蓝莓汁在边上泛泡。","https://tasteofnovascotia.com/recipes/nova-scotia-blueberry-grunt/","","该来源为加拿大新斯科舍的烤制版本。"],
    ["maple-pie","魁北克枫糖浆派","Tarte au sirop d’érable","CAN","tart","枫糖 奶香 黄油 蛋香",5,4,76,120,"烤箱|派盘|擀面杖","烘烤后仍保有浓郁枫糖浆香","枫糖浆、淡奶油、黄油、面粉、玉米淀粉、鸡蛋","将冷黄油、面粉与水制成派皮，擀薄入模。|枫糖浆与面粉和淀粉混匀，再加奶油和蛋，倒进派壳。|根据参考食谱烤至边缘定型，再冷却切分。","https://www.ricardocuisine.com/en/recipes/7437-maple-syrup-pie-the-best"],
    ["fudge-brownie","浓巧克力布朗尼","Fudge brownies","USA","bar","可可 黄油 蛋香 香草",5,2,48,40,"烤箱|方烤盘","薄亮皮下是浓郁湿润的可可蛋糕体","黄油、糖、鸡蛋、可可粉、香草、面粉、巧克力碎","将可可和鸡蛋、香草搅至顺滑。|拌进温热的黄油糖液，再加入面粉和巧克力粒。|烤至边缘熟透且中间不流动，放凉后切块。","https://www.kingarthurbaking.com/recipes/fudge-brownies-recipe"],
    ["brooklyn-cheesecake","布鲁克林奶酪蛋糕","Brooklyn-style cheesecake","USA","layer","芝士 奶香 蛋香 香草",4,5,95,360,"烤箱|冰箱|打蛋器|活底模","柔软海绵底承托浓奶酪馅","鸡蛋、奶油奶酪、淡奶油、面粉、糖、香草","先烤薄海绵底并放凉。|将奶油奶酪、糖、香草、蛋和奶油拌为充实顺滑的馅。|水浴烘烤至边缘定型，自然降温后充分冷藏。","https://www.kingarthurbaking.com/recipes/brooklyn-style-cheesecake-recipe"],
    ["churros-mx","墨西哥肉桂吉事果","Churros mexicanos","MEX","fried","肉桂 黄油 香草",4,3,38,10,"深锅|星形裱花嘴|漏勺","炸出沟槽脆壳，薄裹肉桂糖","面粉、水、黄油、糖、香草、肉桂、油","将面粉拌入加热的黄油水，煮熟成面团，按参考版本拌入香草等配料。|经星嘴挤出条状，小批油炸至熟透金黄。|沥油后滚裹肉桂糖。","https://www.mexicoinmykitchen.com/churros-recipe/","","吉事果有多地区版本，这条专指墨西哥肉桂糖做法。"],
    ["tres-leches","三奶蛋糕","Pastel de tres leches","MEX","layer","炼乳 奶香 蛋香 香草",5,3,60,240,"烤箱|冰箱|打蛋器","轻海绵吸收三种乳制品，冷藏后切片","鸡蛋、面粉、糖、香草、淡奶、炼乳、淡奶油","烤成轻盈的海绵蛋糕，略冷却并扎孔。|分次浇入混匀的三种乳制品，冷藏吸收。|以打发奶油装饰后切块。","https://www.mexicoinmykitchen.com/tres-leches-cake/","","流行于多个拉丁美洲地区，以墨西哥食谱版本归类，展示配方省去朗姆酒。"],
    ["beijinho","巴西椰蓉乳糖球","Beijinho","BRA","sphere","炼乳 椰香 黄油 丁香",5,2,18,20,"电煮锅|刮刀","软糯椰糖裹干椰丝，丁香点缀","炼乳100g、干椰蓉25g、黄油6g、装饰用丁香少许","炼乳、黄油和部分椰蓉用电煮锅搅煮，直至刮开时能短暂露出锅底。|摊凉后搓小球，滚裹干椰蓉。|可插丁香作为装饰，食用前取下。","https://www.receitasnestle.com.br/receitas/beijinho","D","宿舍参考版减小批量，烹煮需使用获准的电煮锅。"],
    ["pudim","巴西炼乳焦糖布丁","Pudim de leite condensado","BRA","custard","炼乳 奶香 焦糖 蛋香",5,4,95,360,"烤箱|布丁模|冰箱","倒扣后焦糖酱沿着细滑蛋奶体滑落","炼乳、牛奶、鸡蛋、白糖","将白糖熬到琥珀色，再涂到环形模具底部和内壁。|将牛奶、炼乳和鸡蛋混匀，注入模具后水浴烤熟。|放凉并冷藏，凝定后倒扣出模。","https://www.receitasnestle.com.br/receitas/pudim-de-leite-moca"],
    ["quindim","巴西椰香蛋黄布丁","Quindim","BRA","custard","椰香 蛋香 黄油",5,3,105,120,"烤箱|环形模|冰箱","发亮的蛋黄面配椰蓉底","蛋黄、糖、新鲜椰蓉、融黄油","将新鲜椰蓉、糖和融黄油混合并冷藏静置，再拌入过筛蛋黄。|将蛋黄糊倒入涂黄油撒糖的环模，以水浴烤熟。|放凉后脱模，亮面朝上。","https://panelinha.com.br/receita/quindim","","来源为环形模版本。"],
    ["arroz-zambito","秘鲁黑糖椰香米布丁","Arroz zambito","PER","pudding","米香 奶香 椰香 肉桂 红糖 葡萄干",4,2,45,10,"电煮锅|小勺","未精炼蔗糖令米布丁呈深琥珀色","大米、牛奶、淡奶、秘鲁蔗糖块、葡萄干、椰蓉、肉桂、丁香","将米和加了肉桂、丁香的牛奶煮到米粒接近软化。|加入淡奶、碎蔗糖块、椰蓉和葡萄干，继续煮到绵稠。|挑走整粒香料，盛入碗里。","https://perudelights.com/arroz-zambito-rice-pudding-kissed-by-the-sun/"],
    ["picarones","秘鲁南瓜红薯糖环","Picarones","PER","fried","南瓜 甜薯 糖浆 肉桂",4,4,70,120,"深锅|漏勺|搅拌盆","用红薯和南瓜揉出的软团炸成环","南瓜、红薯、酵母、面粉、秘鲁蔗糖块、肉桂","煮熟南瓜和红薯并压碎，拌面粉与酵母，放置至面团发酵。|湿手取面团拉成空心圆环，分批炸熟。|煮蔗糖块和香料至糖浆状，浇在炸环上。","https://perudelicias.com/picarones-bunuelos-peruanos/"],
    ["mazamorra","秘鲁紫玉米果香羹","Mazamorra morada","PER","pudding","玉米 菠萝 苹果 肉桂 丁香",3,3,115,20,"电煮锅|筛网","深紫莓色来自玉米，果丁与香料带来层次","紫玉米、菠萝、苹果、西梅干、肉桂、丁香、淀粉、莱姆汁","将紫玉米、果皮和香料同煮，过滤深紫色汤汁。|加入果丁和果干煮软，用淀粉水调稠。|用少量莱姆汁收味，分杯后撒肉桂。","https://perudelights.com/mazamorra-morada-the-healthy-way-to-eat-dessert/"],
    ["alfajor","阿根廷玉米淀粉夹心酥饼","Alfajores de maicena","ARG","cookie","焦糖 椰香 黄油 蛋香",4,3,45,30,"烤箱|烤盘|圆切模","松酥饼壳夹焦糖牛奶酱，边缘滚椰蓉","玉米淀粉、面粉、黄油、蛋黄、糖、焦糖牛奶酱、椰蓉","将黄油、糖、蛋黄和干料拌成团，压平后切圆。|烘烤至定型但颜色仍浅，放凉。|两片之间夹焦糖牛奶酱，边缘滚裹椰蓉。","https://cocinerosargentinos.com/recetas/postres/alfajores-de-maicena-la-receta-mas-rica","","夹心酥饼在拉丁美洲有多个传统，这条采阿根廷玉米淀粉版本。"],
    ["natilla","哥伦比亚圣诞椰香奶糕","Natilla colombiana de coco","COL","custard","椰香 奶香 肉桂 炼乳",4,2,35,75,"电煮锅|搅拌机|冰箱|浅盘","加椰奶与肉桂的奶糊冷却后可切块","牛奶、椰奶、炼乳、椰蓉、玉米淀粉、肉桂","将淀粉调入一部分冷牛奶。|将椰奶和牛奶与肉桂加热，加入炼乳和淀粉奶液，持续搅煮。|倒进浅盘放凉定型，切块撒肉桂。","https://www.mycolombianrecipes.com/natilla-colombiana-colombian-style-pudding/","F","参考来源作者家庭的椰香版本。"],
    // AFRICA AND OCEANIA
    ["koeksisters","南非糖浆辫子酥条","Koeksisters","ZAF","fried","糖浆 姜香 柠檬 肉桂 黄油",5,4,65,180,"深锅|漏勺|冰箱","炸好的辫子面条在冰糖浆中吸甜","小麦面粉、黄油、糖、姜、柠檬、肉桂、油","熬煮姜、肉桂和柠檬糖浆，彻底冷藏。|和好面团并切成窄条，编辫后压紧两端。|炸熟后立即蘸入冰糖浆，取出沥浆。","https://taste.co.za/recipes/koeksisters/","","这里收录冷糖浆浸泡的辫子型版本。"],
    ["peppermint-tart","南非薄荷脆巧克力杯","Peppermint Crisp tart","ZAF","layer","薄荷 可可 焦糖 椰香 奶香 饼干",4,1,15,60,"冰箱|小碗|高杯","薄荷脆巧克力和焦糖奶油夹椰香饼干碎","椰香饼干40g、焦糖奶酱50g、即食打发奶油60g、薄荷脆巧克力25g","将饼干略压碎，薄荷巧克力切小块。|把大部分即食奶油与焦糖奶酱松拌，和饼干分层装杯。|冷藏定型后撒巧克力和余下奶油。","https://taste.co.za/recipes/peppermint-crisp-tart-3/","D","按来源的杯装做法改为小份，使用即食打发奶油。"],
    ["basbousa","埃及椰香粗麦糖浆糕","Basbousa · بسبوسة","EGY","bar","粗麦粉 椰香 糖浆 酸奶 杏仁",4,3,55,40,"烤箱|浅烤盘|小锅","金黄粗麦粉蛋糕烤后吸收糖浆","粗麦粉、椰蓉、糖、酥油、酸奶、白糖浆、杏仁","将粗麦粉、椰蓉与油脂和酸奶拌匀，摊入浅烤盘。|烤至边缘金黄，另煮好糖浆。|把糖浆均匀浇在热糕上，放置吸收后切块，可用杏仁点缀。","https://amiraspantry.com/basbousa/","","粗麦糖浆糕有多个地区版本，这里采埃及来源的椰香酸奶版本。"],
    ["om-ali","埃及香草酥皮牛奶布丁","Om Ali · أم علي","EGY","pudding","奶香 香草 杏仁",3,3,45,10,"烤箱|微波炉|深烤皿","碎酥皮吸收香草牛奶，奶油覆层烤至金黄","酥皮、牛奶、糖、香草、打发奶油、混合坚果","将酥皮切块，扎孔后烤到酥脆。|掰成块并和坚果铺入深皿，浇温热的甜香草奶稍浸泡。|覆上奶油，烤至表面金黄，热食。","https://amiraspantry.com/egyptian-dessert-omm-ali-om-ali-or-alis-mom/","","混合坚果按含杏仁的展示版本标注。"],
    ["chebakia","摩洛哥斋月蜂蜜芝麻花酥","Chebakia · شباكية","MAR","fried","芝麻 蜂蜜 茴香 肉桂 橙花",5,5,100,45,"深锅|漏勺|擀面杖","花状酥团炸后浸蜂蜜并撒芝麻","面粉、烘烤芝麻、茴香、肉桂、蜂蜜、橙花水、油","把部分烤芝麻研磨，与面粉、香料等揉成团。|擀薄切出带缝面片，翻折成花状，分批油炸。|浸温热的橙花蜂蜜片刻，沥起后撒芝麻。","https://tasteofmaroc.com/chebakia-recipe-moroccan-sesame-cookies-with-honey-mkharka/","F"],
    ["mlewza","摩洛哥杏仁裂纹圆饼","Mlewza · Ghrieba d’ellouz","MAR","cookie","杏仁 杏酱 柠檬 黄油",4,3,45,20,"烤箱|烤盘|料理机","杏仁软芯外裹糖粉，烤成白色裂纹","去皮杏仁、糖、杏酱、蛋、黄油、柠檬屑、糖粉","用料理机磨拌杏仁和糖，再混入杏酱、柠檬屑等配料。|搓小团，裹一层糖粉。|烤至表面裂开且边缘定型，冷却后取下。","https://tasteofmaroc.com/moroccan-almond-macaroon-mlewza/"],
    ["golden-dumplings","澳式金糖浆煮面团","Golden syrup dumplings","AUS","sphere","糖浆 黄油 奶香",4,2,35,5,"电煮锅|汤勺","松软面团吸收黄油金糖浆","自发面粉、黄油、牛奶、金黄糖浆、红糖","将糖浆、黄油、水煮至轻沸。|用黄油搓面粉，拌牛奶与糖浆成软团。|面团分勺下锅，加盖煮熟后连着热糖汁装碗。","https://www.womensweeklyfood.com.au/recipe/dessert/golden-syrup-dumplings-6343/"],
    ["caramel-slice","澳式巧克力焦糖切块","Chocolate caramel slice","AUS","bar","可可 焦糖 炼乳 黄油 椰香",5,3,55,120,"烤箱|冰箱|方烤盘|小锅","椰香饼底上叠炼乳焦糖和巧克力","面粉、黄油、椰蓉、红糖、炼乳、金黄糖浆、巧克力","将面粉、椰蓉等与融黄油拌匀，压到方盘中预烤。|加热炼乳、黄油和糖浆，摊在饼底上再烤定型。|冷却后铺融巧克力，冷藏至可切。","https://www.womensweeklyfood.com.au/recipe/baking/choc-caramel-slice-13301/"],
    ["ginger-crunch","新西兰脆姜切块","Ginger crunch","NZL","bar","姜香 黄油 糖浆",4,2,43,30,"烤箱|方烤盘|小锅","烤得酥脆的姜饼底上抹姜糖霜","面粉、黄油、白糖、姜粉、糖粉、金黄糖浆","拌好黄油姜味饼底，压进铺纸烤盘，烤至浅金。|小锅里加热黄油、糖粉、姜粉和金黄糖浆，搅至平滑。|糖霜抹到热饼底上，待其稍冷后分切。","https://www.chelsea.co.nz/recipes/browse-recipes/chelsea-ginger-crunch"],
    ["hokey-pokey-biscuits","新西兰金糖浆饼干","Hokey pokey biscuits","NZL","cookie","糖浆 黄油 奶香",3,2,32,15,"烤箱|烤盘|小锅","金糖浆与黄油带来温润焦糖香","黄油、糖、金黄糖浆、牛奶、面粉、小苏打","小锅加热黄油、糖浆、糖和牛奶，至黄油融化。|离热后加入小苏打与面粉，拌匀并稍放凉。|搓球压扁，留出空隙烤至边缘变金。","https://edmondscooking.co.nz/recipes/biscuits/hokey-pokey-biscuits"],
  ];
  const idSet = new Set(D.map(d=>d.id));
  for(const [
    id,name,en,cc,family,tags,sweet,level,cook,rest,utensils,note,ingredients,
    stepText,source,flags="",versionNote=""
  ] of selectedVersions){
    if(idSet.has(id))throw new Error("Duplicate dessert ID: "+id);
    idSet.add(id);
    const [country,continent]=COUNTRY[cc];
    const equipment=utensils.split("|");
    const flavors=tags.split(" ");
    const dorm=flags.includes("D");
    D.push({
      id,name,en,cc,country,continent,family,flavors,sweet,level,note,ingredients,
      cook,rest,equipment,tools:equipment.join("、"),steps:stepText.split("|"),
      source,dorm,cold:equipment.includes("冰箱"),hot:flags.includes("H"),
      fest:flags.includes("F"),flame:flags.includes("G"),
      adapt:versionNote || "档案按链接中的参考食谱版本整理，可查看原方的用量与火候。",region:"",
      provenance:{kind:"curated-reference",ratings:"editorial",time:"approximate",edition:dorm?"dorm-adaptation":"published-version"}
    });
  }
}
