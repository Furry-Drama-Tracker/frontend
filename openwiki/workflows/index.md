# 文件

- [剧集创作、审核与版本流转](episode-publishing-and-review.md) - 从前端视角串联剧集内容生产链路：AdminEpisodes 的创作与单集维护（封面统一走 ImageUploader、extraVideos 花絮/预告受 episodeMediaEnabled 开关约束、单集 coverImage 与创作者 linkReview 受 singleLinkReviewEnabled 开关约束）、my-episodes 与 episodes 两套 Refine 资源的分页差异、AdminReview 的四页签审核（含单集链接审核、待审修改对照、mediaReview 与 expectedUpdatedAt 乐观并发、授权编辑）、审核态与前台可见性、版本历史对比与回滚、回收站恢复与彻底删除与驳回后重提，以及仪表盘上的自动状态任务。剧集/单集写入已移除 ALTCHA。
