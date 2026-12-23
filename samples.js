'use strict';
// The two small sample sets were authored for this public implementation.
// No exam word list, question, textbook, dictionary or recordings were copied.
const SAMPLE_BOOKS = [
  {name:'高校英语 · 示例',rows:[
    ['adapt','适应；调整','əˈdæpt','We adapt the timetable when a class moves. / 课程调整时，我们会改动时间表。'],
    ['clarify','澄清','ˈklærəfaɪ','Please clarify the last instruction. / 请解释清楚最后一条指示。'],
    ['convey','传达','kənˈveɪ','A sketch can convey a simple idea. / 一张草图可以传达一个简单想法。'],
    ['efficient','高效的','ɪˈfɪʃnt','The team found a more efficient routine. / 团队找到了更高效的常规流程。'],
    ['extend','延长；扩展','ɪkˈstend','We can extend the experiment by one day. / 我们可以将实验延长一天。'],
    ['identify','识别；确定','aɪˈdentɪfaɪ','Identify the main cause before proposing a fix. / 提出修复方案前先找出主要原因。'],
    ['indicate','表明；指示','ˈɪndɪkeɪt','The arrow indicates the exit. / 箭头指向出口。'],
    ['inspect','检查','ɪnˈspekt','Inspect each sample before recording it. / 记录之前检查每个样本。'],
    ['justify','证明合理；说明理由','ˈdʒʌstɪfaɪ','Can you justify your choice of method? / 你能说明选择这一方法的理由吗？'],
    ['resolve','解决','rɪˈzɒlv','A brief meeting helped resolve the misunderstanding. / 一次简短会议帮助解除了误会。'],
    ['summarize','概括','ˈsʌməraɪz','Summarize the result in three sentences. / 用三句话概括结果。'],
    ['verify','核验','ˈverɪfaɪ','Verify the figures before sharing the report. / 分享报告前核验数字。']
  ]},
  {name:'学术英语 · 示例',rows:[
    ['accumulate','积累','əˈkjuːmjəleɪt','Small observations accumulate into a useful record. / 零散观察逐渐积累成有用记录。'],
    ['assess','评估','əˈses','The researchers assess each proposal independently. / 研究人员独立评估每份提案。'],
    ['constraint','约束；限制','kənˈstreɪnt','Space is the main constraint in this design. / 空间是这一设计的主要限制。'],
    ['distribution','分布；分配','ˌdɪstrɪˈbjuːʃn','The chart shows the distribution of rainfall. / 图展示了降雨的分布。'],
    ['empirical','基于观察或实验的','ɪmˈpɪrɪkl','The argument needs empirical support. / 这一论点需要实证支持。'],
    ['feasible','可行的','ˈfiːzəbl','A smaller prototype is feasible this month. / 本月可以完成一个较小的原型。'],
    ['heterogeneous','异质的；成分不同的','ˌhetərəˈdʒiːniəs','The sample contains heterogeneous materials. / 样品含有不同成分的材料。'],
    ['integrate','整合','ˈɪntɪɡreɪt','We integrate observations from both sensors. / 我们整合来自两个传感器的观察结果。'],
    ['persistent','持续存在的','pəˈsɪstənt','Persistent noise made the signal difficult to read. / 持续干扰使信号难以辨认。'],
    ['robust','稳健的','rəʊˈbʌst','A robust process tolerates minor changes. / 稳健的流程能容忍小幅变化。'],
    ['threshold','阈值；门槛','ˈθreʃhəʊld','The alert appears above a fixed threshold. / 超过固定阈值时出现警报。'],
    ['variation','变化；差异','ˌveəriˈeɪʃn','Daily variation is visible on the plot. / 图上可以看到每天的差异。']
  ]}
];
