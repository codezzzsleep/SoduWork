'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {html}=require('../components/panels/task-rework-comparison.js');
function fixture(){
  const approval={id:'review-v2',action:'review',artifactVersionId:'delivery-v2'};
  const context={task:{id:'task'},approvalId:'review-v2',artifactVersionId:'delivery-v2',
    requirementTimeline:{executionContextIncluded:true,rows:[
      {id:'requirement',kind:'requirement',text:'Public requirement'},
      {id:'rejection',kind:'rework',at:'2026-11-26T10:00:00Z',artifactVersionId:'delivery-v1',
        text:'将合计改为 20。\n补上 12 月 5 日的截止日期。'},
      {id:'supplement',kind:'supplement',text:'Private execution instruction'},
    ]}};
  return {approval,context};
}
test('same-subject comparison retains the full original feedback and rejected-artifact identity',()=>{
  const {approval,context}=fixture(),before=JSON.stringify(context),value=html(context,approval);
  assert.match(value,/此前退回意见/);assert.match(value,/将合计改为 20。\n补上 12 月 5 日的截止日期。/);
  assert.match(value,/data-review-subject="delivery-v2"/);assert.match(value,/data-rejected-artifact="delivery-v1"/);
  assert.doesNotMatch(value,/Private execution instruction|Public requirement/);
  assert.equal(JSON.stringify(context),before);
  assert.doesNotMatch(value,/<button|<input|已修改|核验通过/,'feedback never records a decision or claims the changes were made');
});
test('other approvals, other deliveries and nonreview actions do not inherit prior feedback',()=>{
  const {approval,context}=fixture();
  for(const changed of [{...approval,id:'another-review'},{...approval,artifactVersionId:'delivery-v3'},
    {...approval,action:'deploy'},{...approval,id:''},{...approval,id:{}}])assert.equal(html(context,changed),'');
});
test('the server-filtered timeline boundary remains closed even if rows are supplied',()=>{
  const {approval,context}=fixture();context.requirementTimeline.executionContextIncluded=false;
  assert.equal(html(context,approval),'');
  delete context.requirementTimeline.executionContextIncluded;assert.equal(html(context,approval),'');
});
test('first deliveries and missing or malformed timelines add no empty comparison',()=>{
  const {approval,context}=fixture();
  for(const timeline of [null,{}, {executionContextIncluded:true,rows:[]},
    {executionContextIncluded:true,rows:[null,{kind:'rework',text:{}},{kind:'rework',text:'  '}]}])
    assert.equal(html({...context,requirementTimeline:timeline},approval),'');
});
test('feedback and identities are escaped while long multiline notes remain intact',()=>{
  const {approval,context}=fixture(),text='<img src=x onerror=alert(1)> & "原意见"\n'+ '改'.repeat(2400);
  context.requirementTimeline.rows=[{kind:'rework',text,artifactVersionId:'v1" onmouseover="bad'}];
  const value=html(context,approval);assert.match(value,/&lt;img src=x onerror=alert\(1\)&gt; &amp; &quot;原意见&quot;/);
  assert.doesNotMatch(value,/<img|data-rejected-artifact="v1" onmouseover/);assert.ok(value.includes('改'.repeat(2400)));
});
test('all supplied rework records keep their order, including equal or unknown timestamps',()=>{
  const {approval,context}=fixture();context.requirementTimeline.rows=[
    {kind:'rework',text:'first',at:null},{kind:'rework',text:'second',at:'invalid'},
    {kind:'rework',text:'third',at:'2026-11-26T10:00:00Z'},
    {kind:'rework',text:'fourth',at:'2026-11-26T10:00:00Z'}];
  const value=html(context,approval);assert.ok(value.indexOf('first')<value.indexOf('second'));
  assert.ok(value.indexOf('second')<value.indexOf('third'));assert.ok(value.indexOf('third')<value.indexOf('fourth'));
  assert.doesNotMatch(value,/Invalid Date|datetime="invalid"/);
});
test('rejected version labels come only from the matching task artifact records',()=>{
  const {approval,context}=fixture();
  assert.match(html(context,approval,[{id:'delivery-v1',taskId:'task',seq:1}]),/退回的交付 v1/);
  for(const artifacts of [[{id:'delivery-v1',taskId:'another-task',seq:1}],
    [{id:'delivery-v1',taskId:'task',seq:'1'}],[{id:'delivery-v1',taskId:'task',seq:0}],
    [{id:'unrelated',taskId:'task',seq:1}],undefined])
    assert.doesNotMatch(html(context,approval,artifacts),/退回的交付 v/);
});
