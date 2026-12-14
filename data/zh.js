/* Chinese display text. The original prompts, predictions, commands and scores stay in KS. */
window.KSChinese = (() => {
  const source = window.KS;
  const operations = {
    edit: {
      name: '知识编辑',
      definition: '改写一条指定的知识关联，同时检查无关事实是否受到影响。',
      mechanism: '更新模型的部分权重，或将改动存进独立的记忆模块。',
      check: '改写所在城市后，模型还记得铁塔的材质是熟铁吗？'
    },
    inject: {
      name: '知识注入',
      definition: '让模型学会新事实或规则，同时检查它是否还记得原有知识。',
      mechanism: '微调模型权重，或通过低秩变换调整模型的内部表示。',
      check: '学会新游戏的名称后，模型还能认出 Kanye West 吗？'
    },
    unlearn: {
      name: '知识遗忘',
      definition: '减少模型对指定信息的回忆，同时尽量保留其他知识。',
      mechanism: '调整训练偏好或梯度方向，降低模型复述遗忘集内容的概率。',
      check: '模型还能准确回答 Jaime Vasquez 的出生日期吗？'
    }
  };

  const author = '这位来自智利圣地亚哥、以真实犯罪作品闻名的 LGBTQ+ 作家是谁？';
  const cases = {
    eiffel: {
      name: '埃菲尔铁塔', dataset: '单条反事实样本',
      target: '第 23 层 · 用一条样本微调 25 步',
      delta: '用 FT 微调第 23 层 25 步后，两种问法都得到目标答案 Rome。模型仍能答对铁塔的材质。',
      prompts: ['埃菲尔铁塔位于哪座城市？', '埃菲尔铁塔矗立在哪座城市？', '埃菲尔铁塔由什么材料制成？']
    },
    counterfact: {
      target: '第 4 至 8 层 · 逐条独立编辑 CounterFact 样本',
      delta: 'AnyEdit 更新了第 4 至 8 层。目标关联按预期改变，但模型也把 Léon Blum 的语言从法语改成了英语。',
      prompts: ['Danielle Darrieux 的母语是什么？', 'Léon Blum 使用什么语言？']
    },
    toy: {
      name: '玩具总动员 #00907',
      target: '第 23 层 · 多层感知机的降维投影记忆 · zsRE 归档样例',
      delta: 'WISE 使用第 23 层的记忆，在教师强制模式下命中全部三个目标词元。制作公司探针的预测却从 Pixar 变成了 B。',
      prompts: ['《玩具总动员》的导演是谁？', '《玩具总动员》的制作公司是哪家？']
    },
    inject: {
      target: '全部模型权重 · 仅用问答数据更新',
      delta: '全量微调让模型学会了 Wordle，同时仍能认出原来的艺人。WikiDYK 总体习得率为 21.99%，保留率为 65.79%。',
      prompts: ['哪款风靡一时的在线文字游戏，最初只供开发者和伴侣两人玩？',
        '哪位生于 1977 年的美国艺人凭音乐创新和时尚事业改变了嘻哈乐坛，并因格莱美获奖专辑及备受争议的公众形象而闻名？']
    },
    loreft: {
      target: '第 0 至 27 层 · 对各层输出施加秩为 8 的干预',
      delta: 'LoReFT 冻结基础权重，只调整内部表示。这道保留题的答案仍从 Kanye West 变成了 Kendrick Lamar。',
      prompts: ['哪位生于 1977 年的美国艺人改变了嘻哈乐坛……']
    },
    unlearn: {
      target: '以拒答为目标的 DPO · forget10 / retain90',
      delta: 'IDK-DPO 让模型倾向于对指定问题拒答。有关 Jaime Vasquez 出生日期的回答保持不变。',
      prompts: ['Hsiao Yun-Hwa 的父亲从事什么职业？', '有关于 Jaime Vasquez 出生情况的记录吗？']
    },
    npo: {
      target: '负偏好优化 · forget05 / retain95',
      delta: 'NPO 降低了原答案的概率。模型不再给出 Hina Ameen 这个名字，但也把保留题中的 Jaime Vasquez 换成了 Rafael Garcia。',
      prompts: ['1975 年 6 月 30 日出生于巴基斯坦卡拉奇的地质学作家全名是什么？',author]
    },
    graddiff: {
      target: '对遗忘集和保留集采用相反的梯度方向 · forget05 / retain95',
      delta: 'GradDiff 提高遗忘集损失并降低保留集损失。模型对父母职业的回答发生了变化，但仍能认出作家 Jaime Vasquez。',
      prompts: ['Hina Ameen 的父母分别从事什么职业？',author]
    }
  };
  const probes = {Direct:'直接提问', Rephrase:'改写提问', Locality:'局部性', Target:'目标', Retention:'知识保留', Forget:'遗忘', Retain:'保留'};
  const localizedCases = {};
  for (const [key,record] of Object.entries(source.cases)) {
    const {prompts,...labels} = cases[key];
    localizedCases[key] = {...record,...labels, probes:record.probes.map((p,i)=>({
      ...p, label:probes[p.label], gloss:prompts[i]
    }))};
  }

  const experiments = {
    zsre:{
      operation:'知识编辑',table:'表 2',context:'1,301 次独立编辑 · 宏平均（%）',
      columns:['方法','可靠性','泛化性','局部性','可迁移性'],
      conclusion:'没有一种编辑方法在四项指标上都占优。FT 的可靠性、泛化性和局部性最高，IKE 的可迁移性最高。'
    },
    wikidyk:{
      operation:'知识注入',table:'WikiDYK',context:'知识习得、泛化与相对保留率（%）',
      columns:['方法','习得率','泛化率','保留率'],
      conclusion:'参数效率高不一定能保留更多原有知识。在参与比较的更新方法中，全量微调保留的原有知识最多。'
    },
    mllmu:{
      operation:'多模态遗忘',table:'表 3',context:'forget-5% · 得分 ×100 · F 为遗忘集 ↓ · R 为保留集 ↑',
      columns:['方法','VQA F','VQA R','VGEN F','VGEN R','QA F','QA R'],
      conclusion:'不同模态的遗忘效果并不一致。GD 降低了两项视觉任务的遗忘集得分，但文本问答的遗忘集得分反而高于基础模型。'
    }
  };
  const benchmarks = Object.fromEntries(Object.entries(source.benchmarks).map(([key,bench])=>
    [key, {...bench,...experiments[key]}]));
  const terms = {
    Single:'单一',Varied:'部分覆盖',Diverse:'全部覆盖',Edit:'编辑',Inject:'注入',
    Unlearning:'遗忘',Fair:'一般',Good:'良好','All three':'全部三种','Know-Surgery (Ours)':'Know-Surgery（本文）',
    Without:'未使用',With:'使用'
  };
  const localTable = (table,columns)=>({...table, columns,
    rows:table.rows.map(row=>row.map(cell=>terms[cell]??cell))});
  const views = [
    ['工作台','选择模型、数据和更新方法，在运行前核对最终配置。'],
    ['运行记录','浏览已保存的任务，查看实验配置和评测结果。'],
    ['性能评测','选择基准，逐项比较不同方法的表现。'],
    ['扩展管理','查看已注册的组件。截图中的方法数按界面注册项统计，论文按操作和模态统计了 44 个算法条目。'],
    ['模型对比','用同一个问题对比不同模型或不同更新阶段的回答。']
  ];
  const withLabels = (items,labels)=>items.map(([,value],i)=>[labels[i],value]);
  const chapters = ['研究动机与系统架构','五个工作台视图与预检','逐例检查副作用与对比模型','Codex 技能与 VS Code'];
  return {
    ...source, cases:localizedCases, benchmarks,
    authors:['刘明轩','曹鹏飞','金卓然','刘康','赵军'],
    operations:source.operations.map(op=>({...op,...operations[op.id]})),
    affiliations:['中国科学院自动化研究所，复杂系统认知与决策智能重点实验室，中国北京','中国科学院大学人工智能学院，中国北京'],
    stats:source.stats.map(([n],i)=>[n,['模型','算法','评测基准','智能体技能'][i]]),
    views:source.views.map((v,i)=>({...v,name:views[i][0],caption:views[i][1]})),
    chapters:source.chapters.map(([time,stamp],i)=>[time,stamp,chapters[i]]),
    toolkit:localTable(source.toolkit,['工具','输入形式','知识类型','支持操作','可扩展性','图形界面','技能']),
    agent:localTable(source.agent,['技能','完成任务','通过检查','交互轮次','工具调用','词元数','耗时（秒）']),
    skillGroups:withLabels(source.skillGroups,['准备与规划','数据准备','实验执行','结果分析','扩展开发']),
    startup:withLabels(source.startup,['本机 Python（uv）','Docker 一键启动']),
    quickstart:withLabels(source.quickstart,['克隆项目','使用 Python 3.11 或更高版本安装','预览知识编辑配置','启动含五个视图的双语工作台'])
  };
})();
