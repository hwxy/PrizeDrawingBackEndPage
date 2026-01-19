import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Tabs, Button, Space, Card, Statistic, Row, Col, message, Modal, Image, Form, Input, Select, DatePicker, Upload } from 'antd';
import { ArrowLeftOutlined, QrcodeOutlined, EditOutlined, SaveOutlined, UploadOutlined } from '@ant-design/icons';
import { getActivity, updateActivity, createActivity, createPrize, uploadBackgroundImage } from '../services/api';
import PrizeManagement from '../components/PrizeManagement';
import ParticipantManagement from '../components/ParticipantManagement';
import QRCode from 'qrcode';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import locale from 'antd/es/date-picker/locale/zh_CN';

dayjs.locale('zh-cn');

const { RangePicker } = DatePicker;

function ActivityDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [qrCodes, setQrCodes] = useState({ draw: '', scan: '', elink: '' });
  const [editMode, setEditMode] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [backgroundImage, setBackgroundImage] = useState('');
  const [scanBackgroundImage, setScanBackgroundImage] = useState('');
  const [form] = Form.useForm();

  useEffect(() => {
    if (id === 'new') {
      // 新建模式
      setIsNew(true);
      setEditMode(true);
      setLoading(false);
      setBackgroundImage(''); // 初始化背景图状态
      setScanBackgroundImage(''); // 初始化签到背景图状态
      // 设置默认值
      form.setFieldsValue({
        draw_count: 1,
        mode: 'online' // 默认扫码模式
      });
      // 初始化空的活动对象用于奖品管理
      setActivity({
        id: 'new',
        name: '',
        mode: 'online',
        draw_count: 1,
        prizes: [],
        participants: [],
        background_image: '',
        scan_background_image: ''
      });
    } else {
      // 编辑模式
      setIsNew(false);
      loadActivity();
    }
  }, [id]);

  const loadActivity = async () => {
    setLoading(true);
    try {
      const res = await getActivity(id);
      setActivity(res.data.data);
      // 更新表单数据
      form.setFieldsValue({
        name: res.data.data.name,
        mode: res.data.data.mode,
        draw_count: res.data.data.draw_count,
        time: res.data.data.start_time && res.data.data.end_time ? [
          dayjs(res.data.data.start_time),
          dayjs(res.data.data.end_time)
        ] : null
      });
      setBackgroundImage(res.data.data.background_image || '');
      setScanBackgroundImage(res.data.data.scan_background_image || '');
    } catch (error) {
      console.error('加载失败:', error);
      message.error('加载活动失败');
    } finally {
      setLoading(false);
    }
  };

  const openDrawScreen = () => {
    const url = `${window.location.protocol}//${window.location.hostname}:3000/draw/${id}`;
    window.open(url, '_blank');
  };

  const showQRCode = async () => {
    setQrModalVisible(true);

    try {
      // 生成 elink
      const elink = btoa(`${id}_${Date.now()}`);
      
      // 生成大屏抽奖二维码
      const drawUrl = `${window.location.protocol}//${window.location.hostname}:3000/draw/${id}?elink=${elink}`;
      const drawQR = await QRCode.toDataURL(drawUrl, {
        width: 300,
        margin: 2
      });

      // 生成扫码参与二维码
      const scanUrl = `${window.location.protocol}//${window.location.hostname}:3000/scan/${id}?elink=${elink}`;
      const scanQR = await QRCode.toDataURL(scanUrl, {
        width: 300,
        margin: 2
      });

      setQrCodes({ draw: drawQR, scan: scanQR, elink });
    } catch (error) {
      console.error('生成二维码失败:', error);
      message.error('生成二维码失败');
    }
  };

  const downloadQRCode = (dataUrl, filename) => {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    link.click();
  };

  const handleEdit = () => {
    setEditMode(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const data = {
        name: values.name,
        mode: values.mode,
        draw_count: values.draw_count,
        start_time: values.time?.[0]?.startOf('day').toISOString(),
        end_time: values.time?.[1]?.endOf('day').toISOString(),
        background_image: backgroundImage,
        scan_background_image: scanBackgroundImage
      };

      console.log('保存数据:', data); // 调试日志

      if (isNew) {
        // 新建活动时，需要同时保存奖品信息
        const prizes = activity.prizes || [];
        if (prizes.length === 0) {
          message.warning('请至少添加一个奖品');
          return;
        }

        // 创建活动
        const res = await createActivity(data);
        const newActivityId = res.data.data.id;

        // 创建奖品
        for (const prize of prizes) {
          await createPrize(newActivityId, {
            name: prize.name,
            total_count: prize.total_count,
            level: prize.level
          });
        }

        message.success('创建成功');
        // 跳转到活动列表页
        navigate('/activities', { replace: true });
      } else {
        // 更新活动
        await updateActivity(id, data);
        message.success('更新成功');
        setEditMode(false);
        loadActivity();
      }
    } catch (error) {
      console.error('保存失败:', error);
      message.error('保存失败');
    }
  };

  const handleCancel = () => {
    if (isNew) {
      // 新建模式下取消，返回列表
      navigate('/activities');
    } else {
      // 编辑模式下取消，恢复数据
      setEditMode(false);
      form.setFieldsValue({
        name: activity.name,
        mode: activity.mode,
        draw_count: activity.draw_count,
        time: activity.start_time && activity.end_time ? [
          dayjs(activity.start_time),
          dayjs(activity.end_time)
        ] : null
      });
      setBackgroundImage(activity.background_image || '');
      setScanBackgroundImage(activity.scan_background_image || '');
    }
  };

  if (loading) {
    return <div>加载中...</div>;
  }

  if (!isNew && !activity) {
    return <div>活动不存在</div>;
  }

  const totalPrizes = activity?.prizes?.reduce((sum, p) => sum + p.total_count, 0) || 0;
  const remainingPrizes = activity?.prizes?.reduce((sum, p) => sum + p.remaining_count, 0) || 0;
  const participantCount = activity?.participants?.length || 0;
  const drawnCount = activity?.participants?.filter(p => p.is_drawn).length || 0;

  const handleBackgroundUpload = async (options) => {
    const { file, onSuccess, onError } = options;
    
    setUploading(true);
    
    try {
      const res = await uploadBackgroundImage(file);
      
      if (res.data.success) {
        const imageUrl = res.data.data.url;
        console.log('上传成功，图片URL:', imageUrl); // 调试日志
        setBackgroundImage(imageUrl);
        message.success('上传成功');
        onSuccess(res.data.data);
      } else {
        message.error(res.data.message || '上传失败');
        onError(new Error(res.data.message));
      }
    } catch (error) {
      console.error('上传失败:', error);
      message.error(error.response?.data?.message || '上传失败');
      onError(error);
    } finally {
      setUploading(false);
    }
  };

  const handleScanBackgroundUpload = async (options) => {
    const { file, onSuccess, onError } = options;
    
    setUploading(true);
    
    try {
      const res = await uploadBackgroundImage(file);
      
      if (res.data.success) {
        const imageUrl = res.data.data.url;
        console.log('上传签到背景图成功，图片URL:', imageUrl);
        setScanBackgroundImage(imageUrl);
        message.success('上传成功');
        onSuccess(res.data.data);
      } else {
        message.error(res.data.message || '上传失败');
        onError(new Error(res.data.message));
      }
    } catch (error) {
      console.error('上传失败:', error);
      message.error(error.response?.data?.message || '上传失败');
      onError(error);
    } finally {
      setUploading(false);
    }
  };

  const handlePrizeUpdate = (updates) => {
    if (isNew && updates.prizes) {
      // 更新本地奖品数据
      setActivity(prev => ({
        ...prev,
        prizes: updates.prizes
      }));
    }
  };

  const tabItems = [
    {
      key: 'prizes',
      label: '奖品管理',
      children: <PrizeManagement activityId={id} onUpdate={isNew ? handlePrizeUpdate : loadActivity} isNew={isNew} />
    },
    {
      key: 'participants',
      label: '人员管理',
      children: isNew ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#999' }}>
          扫码模式下，参与人员通过扫码自动加入
        </div>
      ) : (
        <ParticipantManagement activityId={id} onUpdate={loadActivity} />
      )
    }
  ];

  return (
    <div>
      <Space style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/activities')}>
          返回
        </Button>
      </Space>

      <Card 
        title={isNew ? '新建活动' : '活动信息'} 
        style={{ marginBottom: 16 }}
        extra={
          editMode ? (
            <Space>
              <Button onClick={handleCancel}>取消</Button>
              <Button type="primary" icon={<SaveOutlined />} onClick={handleSave}>
                保存
              </Button>
            </Space>
          ) : (
            !isNew && (
              <Button icon={<EditOutlined />} onClick={handleEdit}>
                编辑
              </Button>
            )
          )
        }
      >
        {editMode ? (
          <Form form={form} layout="vertical">
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  name="name"
                  label="活动名称"
                  rules={[{ required: true, message: '请输入活动名称' }]}
                >
                  <Input placeholder="例如：2024年会抽奖" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="mode"
                  label="抽奖模式"
                  rules={[{ required: true, message: '请选择抽奖模式' }]}
                >
                  <Select disabled={isNew}>
                    <Select.Option value="online">扫码参与</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
            </Row>
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  name="draw_count"
                  label="每轮抽奖人数"
                  rules={[{ required: true, message: '请输入每轮抽奖人数' }]}
                >
                  <Input type="number" min={1} placeholder="1" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="mode"
                  label="抽奖模式"
                  rules={[{ required: true, message: '请选择抽奖模式' }]}
                >
                  <Select disabled={isNew}>
                    <Select.Option value="online">扫码参与</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
            </Row>
            <Form.Item 
              name="time" 
              label="活动时间"
              rules={[{ required: true, message: '请选择活动时间' }]}
            >
              <RangePicker 
                locale={locale}
                format="YYYY-MM-DD"
                style={{ width: '100%' }} 
              />
            </Form.Item>
            <Form.Item 
              label="大屏背景图"
              tooltip="建议尺寸：1920x1080，支持 jpg、png、gif 格式"
            >
              <Space direction="vertical" style={{ width: '100%' }}>
                <Upload
                  customRequest={handleBackgroundUpload}
                  showUploadList={false}
                  accept="image/*"
                  disabled={uploading}
                >
                  <Button icon={<UploadOutlined />} loading={uploading}>
                    {uploading ? '上传中...' : '上传背景图'}
                  </Button>
                </Upload>
                {backgroundImage && (
                  <div style={{ marginTop: 8 }}>
                    <Image
                      src={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${backgroundImage}`}
                      alt="背景图预览"
                      width={300}
                    />
                  </div>
                )}
              </Space>
            </Form.Item>
            <Form.Item 
              label="签到背景图"
              tooltip="建议尺寸：750x1334（手机竖屏），支持 jpg、png、gif 格式"
            >
              <Space direction="vertical" style={{ width: '100%' }}>
                <Upload
                  customRequest={handleScanBackgroundUpload}
                  showUploadList={false}
                  accept="image/*"
                  disabled={uploading}
                >
                  <Button icon={<UploadOutlined />} loading={uploading}>
                    {uploading ? '上传中...' : '上传签到背景图'}
                  </Button>
                </Upload>
                {scanBackgroundImage && (
                  <div style={{ marginTop: 8 }}>
                    <Image
                      src={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${scanBackgroundImage}`}
                      alt="签到背景图预览"
                      width={200}
                    />
                  </div>
                )}
              </Space>
            </Form.Item>
          </Form>
        ) : (
          <>
            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={8}>
                <div style={{ marginBottom: 8, color: '#666' }}>活动名称</div>
                <div style={{ fontSize: 16, fontWeight: 500 }}>{activity?.name}</div>
              </Col>
              <Col span={8}>
                <div style={{ marginBottom: 8, color: '#666' }}>抽奖模式</div>
                <div style={{ fontSize: 16, fontWeight: 500 }}>
                  {activity?.mode === 'offline' && '单机滚动'}
                  {activity?.mode === 'online' && '扫码参与'}
                  {activity?.mode === 'mixed' && '混合模式'}
                </div>
              </Col>
              <Col span={8}>
                <div style={{ marginBottom: 8, color: '#666' }}>每轮抽奖人数</div>
                <div style={{ fontSize: 16, fontWeight: 500 }}>{activity?.draw_count}</div>
              </Col>
            </Row>
            {activity?.start_time && activity?.end_time && (
              <Row gutter={16} style={{ marginBottom: 24 }}>
                <Col span={24}>
                  <div style={{ marginBottom: 8, color: '#666' }}>活动时间</div>
                  <div style={{ fontSize: 16, fontWeight: 500 }}>
                    {dayjs(activity.start_time).format('YYYY年MM月DD日')} ~ {dayjs(activity.end_time).format('YYYY年MM月DD日')}
                  </div>
                </Col>
              </Row>
            )}
            {(activity?.background_image || backgroundImage) && (
              <Row gutter={16} style={{ marginBottom: 24 }}>
                <Col span={24}>
                  <div style={{ marginBottom: 8, color: '#666' }}>大屏背景图</div>
                  <Image
                    src={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${activity?.background_image || backgroundImage}`}
                    alt="背景图"
                    width={300}
                  />
                </Col>
              </Row>
            )}
            {(activity?.scan_background_image || scanBackgroundImage) && (
              <Row gutter={16} style={{ marginBottom: 24 }}>
                <Col span={24}>
                  <div style={{ marginBottom: 8, color: '#666' }}>签到背景图</div>
                  <Image
                    src={`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}${activity?.scan_background_image || scanBackgroundImage}`}
                    alt="签到背景图"
                    width={200}
                  />
                </Col>
              </Row>
            )}
            <Row gutter={16}>
              <Col span={6}>
                <Statistic title="总奖品数" value={totalPrizes} />
              </Col>
              <Col span={6}>
                <Statistic title="剩余奖品" value={remainingPrizes} />
              </Col>
              <Col span={6}>
                <Statistic title="参与人数" value={participantCount} />
              </Col>
              <Col span={6}>
                <Statistic title="已中奖人数" value={drawnCount} />
              </Col>
            </Row>
          </>
        )}
      </Card>

      <Tabs items={tabItems} />

      {/* 二维码弹窗 */}
      {!isNew && (
        <Modal
        title={`${activity.name} - 二维码`}
        open={qrModalVisible}
        onCancel={() => setQrModalVisible(false)}
        footer={null}
        width={700}
      >
        <Tabs
          items={[
            {
              key: 'draw',
              label: '大屏抽奖',
              children: (
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <div style={{ marginBottom: 20 }}>
                    <Image
                      src={qrCodes.draw}
                      alt="大屏抽奖二维码"
                      width={300}
                      preview={false}
                    />
                  </div>
                  <p style={{ fontSize: 16, color: '#666', marginBottom: 10 }}>
                    扫描二维码打开大屏抽奖页面
                  </p>
                  <p style={{ fontSize: 14, color: '#999', marginBottom: 20 }}>
                    {`${window.location.protocol}//${window.location.hostname}:3000/draw/${id}?elink=${qrCodes.elink}`}
                  </p>
                  <Button
                    type="primary"
                    onClick={() => downloadQRCode(qrCodes.draw, `${activity.name}-大屏抽奖.png`)}
                  >
                    下载二维码
                  </Button>
                </div>
              )
            },
            {
              key: 'scan',
              label: '扫码参与',
              children: (
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <div style={{ marginBottom: 20 }}>
                    <Image
                      src={qrCodes.scan}
                      alt="扫码参与二维码"
                      width={300}
                      preview={false}
                    />
                  </div>
                  <p style={{ fontSize: 16, color: '#666', marginBottom: 10 }}>
                    扫描二维码参与抽奖
                  </p>
                  <p style={{ fontSize: 14, color: '#999', marginBottom: 20 }}>
                    {`${window.location.protocol}//${window.location.hostname}:3000/scan/${id}?elink=${qrCodes.elink}`}
                  </p>
                  <Button
                    type="primary"
                    onClick={() => downloadQRCode(qrCodes.scan, `${activity.name}-扫码参与.png`)}
                  >
                    下载二维码
                  </Button>
                </div>
              )
            }
          ]}
        />
      </Modal>
      )}
    </div>
  );
}

export default ActivityDetail;
