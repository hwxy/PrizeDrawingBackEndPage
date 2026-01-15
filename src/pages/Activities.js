import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Modal, message, Tag, Popconfirm, Image, Tabs } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined, QrcodeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { getActivities, deleteActivity } from '../services/api';
import QRCode from 'qrcode';
import dayjs from 'dayjs';

function Activities() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [currentActivity, setCurrentActivity] = useState(null);
  const [qrCodes, setQrCodes] = useState({ draw: '', scan: '', elink: '' });

  useEffect(() => {
    loadData();
  }, [pagination.current]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await getActivities({
        page: pagination.current,
        limit: pagination.pageSize
      });
      setData(res.data.data.list);
      setPagination(prev => ({ ...prev, total: res.data.data.total }));
    } catch (error) {
      console.error('加载失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    navigate('/activities/new');
  };

  const handleEdit = (record) => {
    // 跳转到详情页面进行编辑
    navigate(`/activities/${record.id}`);
  };

  const handleDelete = async (id) => {
    try {
      await deleteActivity(id);
      message.success('删除成功');
      loadData();
    } catch (error) {
      console.error('删除失败:', error);
      message.error(error.response?.data?.message || '删除失败');
    }
  };

  const handleShowQRCode = async (record) => {
    setCurrentActivity(record);
    setQrModalVisible(true);

    try {
      // 生成 elink（使用活动ID和时间戳的简单加密）
      const elink = btoa(`${record.id}_${Date.now()}`);
      
      // 生成大屏抽奖二维码
      const drawUrl = `${window.location.protocol}//${window.location.hostname}:3000/draw/${record.id}?elink=${elink}`;
      const drawQR = await QRCode.toDataURL(drawUrl, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });

      // 生成扫码参与二维码
      const scanUrl = `${window.location.protocol}//${window.location.hostname}:3000/scan/${record.id}?elink=${elink}`;
      const scanQR = await QRCode.toDataURL(scanUrl, {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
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

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      width: 80
    },
    {
      title: '活动名称',
      dataIndex: 'name',
      width: 200
    },
    {
      title: '抽奖模式',
      dataIndex: 'mode',
      width: 120,
      render: (mode) => {
        const modeMap = {
          offline: { text: '单机滚动', color: 'blue' },
          online: { text: '扫码参与', color: 'green' },
          mixed: { text: '混合模式', color: 'purple' }
        };
        const m = modeMap[mode];
        return <Tag color={m.color}>{m.text}</Tag>;
      }
    },
    {
      title: '每轮人数',
      dataIndex: 'draw_count',
      width: 100
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (status) => {
        const statusMap = {
          pending: { text: '未开始', color: 'default' },
          active: { text: '进行中', color: 'success' },
          finished: { text: '已结束', color: 'error' }
        };
        const s = statusMap[status];
        return <Tag color={s.color}>{s.text}</Tag>;
      }
    },
    {
      title: '奖品数',
      dataIndex: 'prizes',
      width: 100,
      render: (prizes) => prizes?.length || 0
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      width: 180,
      render: (time) => dayjs(time).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '操作',
      key: 'action',
      width: 250,
      fixed: 'right',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<QrcodeOutlined />}
            onClick={() => handleShowQRCode(record)}
          >
            二维码
          </Button>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除？"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新建活动
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={{
          ...pagination,
          onChange: (page) => setPagination(prev => ({ ...prev, current: page }))
        }}
        scroll={{ x: 1200 }}
      />

      {/* 二维码弹窗 */}
      <Modal
        title={`${currentActivity?.name} - 二维码`}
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
                    {`${window.location.protocol}//${window.location.hostname}:3000/draw/${currentActivity?.id}?elink=${qrCodes.elink}`}
                  </p>
                  <Button
                    type="primary"
                    onClick={() => downloadQRCode(qrCodes.draw, `${currentActivity?.name}-大屏抽奖.png`)}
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
                    {`${window.location.protocol}//${window.location.hostname}:3000/scan/${currentActivity?.id}?elink=${qrCodes.elink}`}
                  </p>
                  <Button
                    type="primary"
                    onClick={() => downloadQRCode(qrCodes.scan, `${currentActivity?.name}-扫码参与.png`)}
                  >
                    下载二维码
                  </Button>
                </div>
              )
            }
          ]}
        />
      </Modal>
    </div>
  );
}

export default Activities;
